import Chevron from '../shared/Chevron.jsx'

const PANEL_TABS = [
  { id: 'discover', label: 'Discover' },
  { id: 'jobs', label: 'Jobs' },
]

function RunningDot() {
  return <span style={{ display: 'inline-block', width: '6px', height: '6px', borderRadius: '50%', background: 'var(--warning)' }} />
}

export default function PanelControl({ tab, onSelectTab, hasRunningJobs, style: customStyle = {} }) {
  const isMinimized = tab === null

  return (
    <div style={{
      width: '100%', display: 'flex', alignItems: 'center', gap: '4px',
      background: 'var(--bg-secondary)', border: '1px solid var(--border)',
      borderRadius: '9px', padding: '3px', boxSizing: 'border-box',
      ...customStyle,
    }}>
      <div
        role={isMinimized ? undefined : 'tablist'}
        style={{ flex: 1, position: 'relative', display: 'grid', gridTemplateColumns: '1fr 1fr', alignItems: 'center' }}
      >
        {isMinimized ? (
          <span style={{
            position: 'absolute', left: '50%', top: '50%', transform: 'translate(-50%, -50%)',
            color: 'var(--text-hint)', fontSize: '12px', lineHeight: 1, pointerEvents: 'none', userSelect: 'none',
          }}>
            |
          </span>
        ) : (
          <div style={{
            position: 'absolute', top: 0, bottom: 0, left: 0, width: '50%',
            background: 'var(--bg-card)', borderRadius: '7px', boxShadow: 'var(--shadow-sm)',
            transform: tab === 'jobs' ? 'translateX(100%)' : 'translateX(0%)',
            transition: 'transform 0.22s cubic-bezier(0.4, 0, 0.2, 1)', pointerEvents: 'none', zIndex: 1,
          }} />
        )}

        {PANEL_TABS.map(({ id, label }) => {
          const active = tab === id
          return (
            <button
              key={id}
              type="button"
              role={isMinimized ? undefined : 'tab'}
              aria-selected={isMinimized ? undefined : active}
              onClick={() => onSelectTab(active ? null : id)}
              onMouseEnter={isMinimized ? (e => { e.currentTarget.style.color = 'var(--text-primary)'; e.currentTarget.style.background = 'var(--bg-card)' }) : undefined}
              onMouseLeave={isMinimized ? (e => { e.currentTarget.style.color = 'var(--text-muted)'; e.currentTarget.style.background = 'transparent' }) : undefined}
              style={{
                position: 'relative', zIndex: 2, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '5px',
                border: 'none', background: 'transparent', fontSize: '12.5px', fontWeight: 700,
                padding: '6px 10px', borderRadius: '7px', cursor: 'pointer',
                color: active ? 'var(--text-primary)' : 'var(--text-muted)',
                transition: 'color 0.18s ease, background 0.15s',
              }}
            >
              {label}
              {id === 'jobs' && hasRunningJobs && <RunningDot />}
            </button>
          )
        })}
      </div>

      <button
        type="button"
        onClick={() => onSelectTab(isMinimized ? 'discover' : null)}
        title={isMinimized ? 'Expand jobs and discover' : 'Collapse jobs and discover'}
        aria-label={isMinimized ? 'Expand jobs and discover' : 'Collapse jobs and discover'}
        onMouseEnter={e => { e.currentTarget.style.color = 'var(--text-primary)'; e.currentTarget.style.background = 'var(--bg-primary)' }}
        onMouseLeave={e => { e.currentTarget.style.color = 'var(--text-muted)'; e.currentTarget.style.background = 'transparent' }}
        style={{
          background: 'transparent', border: 'none', padding: '4px 6px', cursor: 'pointer',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          color: 'var(--text-muted)', borderRadius: '6px', flexShrink: 0, transition: 'color 0.15s, background 0.15s',
        }}
      >
        <Chevron direction={isMinimized ? 'down' : 'up'} size={14} strokeWidth={2.5} />
      </button>
    </div>
  )
}
