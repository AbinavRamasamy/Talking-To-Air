import { useCallback, useState } from 'react'
import AccountMenu from './AccountMenu.jsx'
import { SidebarHeader, SidebarNav } from './SidebarChrome.jsx'
import { separatorStyle } from './sidebarHelpers.js'
import { ChatsList, ConnectionsList, FilesList } from './SidebarLists.jsx'
import { CollapsedSectionContent } from './CollapsedItems.jsx'

export default function SessionSidebar({
  sessions,
  hasMoreSessions = false,
  onLoadMoreSessions,
  threadId,
  turnStatus = {},
  onSwitch,
  onNew,
  onDelete,
  onLogout,
  user,
  artifacts = [],
  collapsed = false,
  onCollapse,
  onExpand,
  focusedOutput,
  onFocusOutput,
  compareMode = 'off',
  compareSelection = [],
  onToggleCompareSlot,
}) {
  const [nav, setNav] = useState('chats')

  const handleDelete = useCallback((event, id) => {
    event.stopPropagation()
    if (!window.confirm('Delete this session?\n\nThis action cannot be undone.')) return
    onDelete(id)
  }, [onDelete])

  const handleManageConnectors = useCallback(() => setNav('connectors'), [])
  const outputProps = { artifacts, focusedOutput, onFocusOutput, compareMode, compareSelection, onToggleCompareSlot }

  return (
    <div
      className="session-sidebar"
      style={{
        width:         collapsed ? '80px' : '232px',
        flexShrink:    0,
        background:    'var(--bg-card)',
        borderRight:   '1px solid var(--border)',
        display:       'flex',
        flexDirection: 'column',
        overflow:      'hidden',
        position:      'relative',
        boxSizing:     'border-box',
        height:        '100%',
        transition:    'width 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
      }}
    >
      {/* Collapsed sidebar view */}
      <div
        style={{
          position: 'absolute', top: 0, left: 0, bottom: 0, width: '79px',
          display: 'flex', flexDirection: 'column', alignItems: 'center',
          overflow: 'hidden', padding: '16px 8px', boxSizing: 'border-box',
          opacity: collapsed ? 1 : 0,
          pointerEvents: collapsed ? 'auto' : 'none',
          transition: 'opacity 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
        }}
      >
        <SidebarHeader collapsed onNew={onNew} onToggle={onExpand} />

        <div style={separatorStyle} />

        {/* Clicking nav icons in collapsed view switches section in-place without auto-expanding */}
        <SidebarNav activeNav={nav} collapsed onSelect={setNav} />

        <div style={separatorStyle} />

        <CollapsedSectionContent
          nav={nav}
          sessions={sessions}
          threadId={threadId}
          turnStatus={turnStatus}
          onSwitch={onSwitch}
          {...outputProps}
        />

        <div style={{ ...separatorStyle, margin: '8px auto 12px' }} />

        <div style={{ width: '100%', display: 'flex', justifyContent: 'center' }}>
          <AccountMenu
            user={user}
            onLogout={onLogout}
            onManageConnectors={handleManageConnectors}
            collapsed={true}
          />
        </div>
      </div>

      {/* Expanded sidebar view */}
      <div
        style={{
          position: 'absolute', top: 0, left: 0, bottom: 0, width: '232px',
          display: 'flex', flexDirection: 'column', overflow: 'hidden',
          padding: '16px 14px', boxSizing: 'border-box',
          opacity: collapsed ? 0 : 1,
          pointerEvents: collapsed ? 'none' : 'auto',
          transition: 'opacity 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
        }}
      >
        <SidebarHeader collapsed={false} onNew={onNew} onToggle={onCollapse} />

        <SidebarNav activeNav={nav} collapsed={false} onSelect={setNav} />

        {nav === 'chats' && (
          <ChatsList
            sessions={sessions}
            threadId={threadId}
            turnStatus={turnStatus}
            hasMoreSessions={hasMoreSessions}
            onLoadMoreSessions={onLoadMoreSessions}
            onSwitch={onSwitch}
            onDelete={handleDelete}
          />
        )}

        {nav === 'files' && <FilesList {...outputProps} />}

        {nav === 'connectors' && <ConnectionsList />}

        <div style={{ marginTop: 'auto' }}>
          <AccountMenu
            user={user}
            onLogout={onLogout}
            onManageConnectors={handleManageConnectors}
            collapsed={false}
          />
        </div>
      </div>
    </div>
  )
}
