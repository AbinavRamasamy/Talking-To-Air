import Chevron from './Chevron'

// Thin clickable rail standing in for a side column while it's manually
// collapsed -- keeps a one-click way back rather than the column just
// vanishing.
export default function CollapsedRail({ label, onExpand }) {
  return (
    <button
      type="button"
      onClick={onExpand}
      title={`Show ${label}`}
      aria-label={`Show ${label}`}
      style={{
        width: '28px', height: '100%', flexShrink: 0, border: 'none', cursor: 'pointer',
        background: 'var(--bg-card)', color: 'var(--text-muted)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        borderLeft: 'none', borderRight: 'none',
        transition: 'color 0.15s, background 0.15s',
      }}
      onMouseEnter={e => { e.currentTarget.style.color = 'var(--text-primary)'; e.currentTarget.style.background = 'var(--bg-secondary)' }}
      onMouseLeave={e => { e.currentTarget.style.color = 'var(--text-muted)'; e.currentTarget.style.background = 'var(--bg-card)' }}
    >
      <Chevron direction="right" size={12} />
    </button>
  )
}
