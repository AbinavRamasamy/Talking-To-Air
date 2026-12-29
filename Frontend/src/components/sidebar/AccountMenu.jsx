import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import Chevron from '../shared/Chevron.jsx'
import { accountSummary } from '../../utils/accountDisplay.js'
import { cardSurfaceStyle, ellipsisStyle } from './sidebarHelpers.js'

// Sidebar account footer and fixed-position account details popover.

const menuButtonStyle = {
  display: 'flex', alignItems: 'center', gap: '8px', width: '100%', padding: '8px 10px',
  background: 'transparent', border: 'none', borderRadius: '6px', cursor: 'pointer',
  fontSize: '12.5px', color: 'var(--text-primary)', textAlign: 'left', fontFamily: 'var(--font)',
}

const popoverStyle = {
  ...cardSurfaceStyle,
  position: 'fixed', width: '240px', zIndex: 100,
  padding: '12px', display: 'flex', flexDirection: 'column', gap: '10px',
}

const ACTION_ITEMS = [
  { id: 'connectors', label: 'Manage connectors', paths: ['M12 2v4M12 18v4M2 12h4M18 12h4'], circle: true },
  { id: 'logout', label: 'Sign out', paths: ['M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4', 'M16 17l5-5-5-5', 'M21 12H9'] },
]

function AccountAvatar({ size, initials, avatarRef }) {
  return (
    <div
      ref={avatarRef}
      style={{
        width: size, height: size, borderRadius: '50%', background: 'var(--teal)', color: 'white',
        display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700,
        fontSize: size > 32 ? '14px' : '12px', flexShrink: 0,
      }}
    >
      {initials}
    </div>
  )
}

function DetailRow({ label, value }) {
  if (!value) return null
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', gap: '10px', fontSize: '11.5px' }}>
      <span style={{ color: 'var(--text-muted)' }}>{label}</span>
      <span style={{ color: 'var(--text-secondary)', ...ellipsisStyle }}>{value}</span>
    </div>
  )
}

function AccountPopover({ account, popupPos, onManageConnectors, onLogout, onClose }) {
  const handleAction = (id) => {
    if (id === 'connectors') { onClose(); onManageConnectors() }
    else if (id === 'logout') onLogout()
  }

  return (
    <div role="dialog" aria-label="Account" style={{ ...popoverStyle, bottom: `${popupPos.bottom}px`, left: `${popupPos.left}px` }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
        <AccountAvatar size={40} initials={account.initials} />
        <div style={{ minWidth: 0 }}>
          <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)', ...ellipsisStyle }}>{account.name}</div>
          {account.email && (
            <div style={{ fontSize: '11.5px', color: 'var(--text-muted)', ...ellipsisStyle }} title={account.email}>{account.email}</div>
          )}
        </div>
      </div>
      {(account.memberSince || account.lastSignIn) && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
          <DetailRow label="Member since" value={account.memberSince} />
          <DetailRow label="Last sign-in" value={account.lastSignIn} />
        </div>
      )}
      <div style={{ borderTop: '1px solid var(--border)', paddingTop: '6px', display: 'flex', flexDirection: 'column' }}>
        {ACTION_ITEMS.map(({ id, label, paths, circle }) => (
          <button key={id} type="button" className="account-menu-item" style={menuButtonStyle} onClick={() => handleAction(id)}>
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" style={{ color: 'var(--text-muted)', flexShrink: 0 }}>
              {circle && <circle cx="12" cy="12" r="3" />}
              {paths.map((d) => <path key={d} d={d} />)}
            </svg>
            {label}
          </button>
        ))}
      </div>
    </div>
  )
}

function AccountTrigger({ account, collapsed, open, onToggle, avatarRef }) {
  const label = collapsed ? (account.name ? `${account.name} (Account)` : 'Account') : 'Account'
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-haspopup="dialog"
      aria-expanded={open}
      title={label}
      aria-label={collapsed ? label : undefined}
      className={collapsed ? 'account-menu-item account-menu-avatar-btn' : 'account-menu-item'}
      style={{
        ...menuButtonStyle,
        width: collapsed ? '46px' : '100%',
        height: '46px',
        boxSizing: 'border-box',
        borderRadius: collapsed ? '8px' : '6px',
        padding: collapsed ? 0 : '4px',
        gap: collapsed ? 0 : '10px',
        justifyContent: collapsed ? 'center' : 'flex-start',
        background: open ? 'var(--bg-secondary)' : 'transparent',
        transition: 'background 0.15s',
      }}
    >
      <AccountAvatar size={32} initials={account.initials} avatarRef={avatarRef} />
      {!collapsed && (
        <>
          <div style={{ minWidth: 0, flex: 1 }}>
            <div style={{ fontSize: '12.5px', fontWeight: 700, color: 'var(--text-primary)', ...ellipsisStyle }}>{account.name}</div>
            {account.email && <div style={{ fontSize: '11px', color: 'var(--text-muted)', ...ellipsisStyle }}>{account.email}</div>}
          </div>
          <Chevron
            direction="up"
            size={14}
            style={{ color: 'var(--text-muted)', flexShrink: 0, transform: open ? 'rotate(180deg)' : 'rotate(0deg)', transition: 'transform 0.2s ease' }}
          />
        </>
      )}
    </button>
  )
}

function measurePopupPos(avatarEl) {
  const rect = avatarEl.getBoundingClientRect()
  // Align card left edge to the avatar circle; 15px above the 32px avatar keeps an 8px gap above the 46px button.
  return {
    bottom: Math.max(8, window.innerHeight - rect.top + 15),
    left: Math.max(8, rect.left),
  }
}

export default memo(function AccountMenu({ user, onLogout, onManageConnectors, collapsed = false }) {
  const [openState, setOpenState] = useState({ open: false, forCollapsed: collapsed })
  const open = openState.forCollapsed === collapsed ? openState.open : false
  const rootRef = useRef(null)
  const avatarRef = useRef(null)
  const account = useMemo(() => accountSummary(user), [user])
  const [popupPos, setPopupPos] = useState({ bottom: 70, left: 14 })

  const closeMenu = useCallback(() => {
    setOpenState({ open: false, forCollapsed: collapsed })
  }, [collapsed])

  useLayoutEffect(() => {
    if (!open) return undefined
    const updatePosition = () => {
      if (avatarRef.current) setPopupPos(measurePopupPos(avatarRef.current))
    }
    updatePosition()
    window.addEventListener('resize', updatePosition)
    return () => window.removeEventListener('resize', updatePosition)
  }, [open])

  useEffect(() => {
    if (!open) return undefined
    const onMouseDown = (e) => { if (rootRef.current && !rootRef.current.contains(e.target)) closeMenu() }
    const onKeyDown = (e) => { if (e.key === 'Escape') closeMenu() }
    document.addEventListener('mousedown', onMouseDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('mousedown', onMouseDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open, closeMenu])

  const toggleOpen = () => setOpenState((prev) => ({
    open: !(prev.forCollapsed === collapsed && prev.open),
    forCollapsed: collapsed,
  }))

  return (
    <div
      ref={rootRef}
      style={{
        position: 'relative',
        borderTop: collapsed ? 'none' : '1px solid var(--border)',
        paddingTop: collapsed ? '0' : '12px',
        marginTop: collapsed ? '0' : '10px',
        display: 'flex',
        justifyContent: collapsed ? 'center' : 'stretch',
        width: '100%',
        boxSizing: 'border-box',
      }}
    >
      {open && (
        <AccountPopover
          account={account}
          popupPos={popupPos}
          onManageConnectors={onManageConnectors}
          onLogout={onLogout}
          onClose={closeMenu}
        />
      )}
      <AccountTrigger account={account} collapsed={collapsed} open={open} onToggle={toggleOpen} avatarRef={avatarRef} />
    </div>
  )
})
