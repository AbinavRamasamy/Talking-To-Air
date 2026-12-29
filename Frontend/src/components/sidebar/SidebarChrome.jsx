import { memo } from 'react'
import Chevron from '../shared/Chevron.jsx'
import { NAV_ITEMS, STATUS_LABEL } from './sidebarHelpers.js'

function NavIcon({ name, size = 15 }) {
  if (name === 'chats') {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" style={{ flexShrink: 0 }}>
        <path d="M4 5.5h16v10.5H9.5L5 20v-4H4z" strokeLinejoin="round" />
      </svg>
    )
  }
  if (name === 'files') {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" style={{ flexShrink: 0 }}>
        <path d="M4 6.5h6l1.6 2H20V18H4z" strokeLinejoin="round" />
      </svg>
    )
  }
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" style={{ flexShrink: 0 }}>
      <path d="M9 12a3 3 0 1 0 6 0 3 3 0 0 0-6 0z" />
      <path d="M6 12H3m18 0h-3M12 6V3m0 18v-3" strokeLinecap="round" />
    </svg>
  )
}

export const SidebarHeader = memo(function SidebarHeader({ collapsed, onNew, onToggle }) {
  return (
    <div style={{
      display: 'flex', alignItems: 'center', width: '100%',
      justifyContent: collapsed ? 'center' : 'flex-start',
      gap: collapsed ? '6px' : '8px',
      marginBottom: collapsed ? 0 : '16px',
    }}>
      <button
        type="button"
        className="sidebar-new-btn"
        onClick={onNew}
        title="New chat"
        aria-label="New chat"
        style={{
          flex: collapsed ? 'none' : 1,
          width: collapsed ? '32px' : undefined,
          height: collapsed ? '32px' : '38px',
          borderRadius: collapsed ? '8px' : '9px',
          background: 'var(--teal)', color: 'white',
          border: 'none', fontFamily: 'inherit', fontWeight: 700, fontSize: '13px', cursor: 'pointer',
          display: 'flex', alignItems: 'center',
          justifyContent: collapsed ? 'center' : 'flex-start',
          gap: '7px', padding: collapsed ? 0 : '0 12px', transition: 'opacity 0.15s',
        }}
      >
        <span style={{ fontSize: collapsed ? '16px' : '15px', lineHeight: 1 }}>+</span>
        {!collapsed && 'New chat'}
      </button>
      {onToggle && (
        <button
          type="button"
          className="sidebar-icon-btn"
          onClick={onToggle}
          title={collapsed ? 'Expand sidebar' : 'Minimize sidebar'}
          aria-label={collapsed ? 'Expand sidebar' : 'Minimize sidebar'}
          style={{
            background: 'transparent', border: 'none', padding: '4px', cursor: 'pointer',
            display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
            color: 'var(--text-muted)', borderRadius: '4px', transition: 'color 0.15s, background 0.15s',
          }}
        >
          <Chevron direction={collapsed ? 'right' : 'left'} size={14} />
        </button>
      )}
    </div>
  )
})

export const SidebarNav = memo(function SidebarNav({ activeNav, collapsed, onSelect }) {
  return (
    <div style={{
      display: 'flex', flexDirection: 'column',
      alignItems: collapsed ? 'center' : 'stretch',
      gap: collapsed ? '6px' : '1px',
      marginBottom: collapsed ? 0 : '16px',
      width: collapsed ? '100%' : undefined,
    }}>
      {NAV_ITEMS.map(({ id, label, icon }) => {
        const active = activeNav === id
        return (
          <button
            key={id}
            type="button"
            className={`sidebar-nav-btn${active ? ' is-active' : ''}`}
            onClick={() => onSelect(id)}
            title={collapsed ? label : undefined}
            aria-label={collapsed ? label : undefined}
            aria-current={active ? 'page' : undefined}
            style={collapsed ? {
              width: '36px', height: '36px', borderRadius: '8px', border: 'none',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              background: active ? 'var(--bg-secondary)' : 'transparent',
              color: active ? 'var(--text-primary)' : 'var(--text-secondary)',
              cursor: 'pointer', transition: 'background 0.15s, color 0.15s', padding: 0,
            } : {
              display: 'flex', alignItems: 'center', gap: '9px', padding: '8px 10px', borderRadius: '7px',
              border: 'none', width: '100%', textAlign: 'left', fontFamily: 'inherit',
              fontSize: '13px', fontWeight: active ? 700 : 600,
              color: active ? 'var(--text-primary)' : 'var(--text-secondary)',
              background: active ? 'var(--bg-secondary)' : 'transparent', cursor: 'pointer',
            }}
          >
            <NavIcon name={icon} size={collapsed ? 16 : 15} />
            {!collapsed && label}
          </button>
        )
      })}
    </div>
  )
})

/** The badge on a "Recent analyses" row: a thread this browser sent a
 * message to, told apart from an ordinary row by what its turn is doing.
 *
 * Absent entirely once the user is looking at the thread it describes
 * (`SessionRow`/`CollapsedSessionItem` only pass a status for rows that are
 * not `threadId`): the chat panel already shows that one's own progress, and
 * a second indicator saying the same thing would just be noise next to it.
 */
export function TurnStatusDot({ status }) {
  if (!status) return null
  const color = status === 'running' ? 'var(--teal)' : status === 'done' ? 'var(--success)' : 'var(--error)'
  return (
    <span
      title={STATUS_LABEL[status]}
      aria-label={STATUS_LABEL[status]}
      style={{
        width: '7px', height: '7px', borderRadius: '50%', flexShrink: 0,
        background: color,
        animation: status === 'running' ? 'tta-turn-pulse 1.1s ease-in-out infinite' : 'none',
      }}
    />
  )
}

export function DownloadIcon({ size = 13 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" style={{ flexShrink: 0 }}>
      <path d="M12 4v12m0 0l-4.5-4.5M12 16l4.5-4.5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M5 19h14" strokeLinecap="round" />
    </svg>
  )
}
