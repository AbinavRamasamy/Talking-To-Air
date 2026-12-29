import PanelControl from '../rightPanel/PanelControl.jsx'

const PANEL_COUNTS = [2, 3, 4]

const compareButtonStyle = {
  fontSize: '12.5px', fontWeight: 700, color: 'var(--teal-text)',
  background: 'var(--teal-light)', border: '1px solid var(--teal)',
  borderRadius: '7px', padding: '7px 12px', cursor: 'pointer',
}
const countButtonStyle = {
  fontSize: '12.5px', fontWeight: 700, color: 'var(--text-primary)',
  background: 'var(--bg-card)', border: '1px solid var(--border)',
  borderRadius: '7px', padding: '6px 12px', cursor: 'pointer', minWidth: '32px',
}
const exitButtonStyle = {
  fontSize: '12.5px', fontWeight: 700, color: 'var(--text-secondary)',
  background: 'var(--bg-card)', border: '1px solid var(--border)',
  borderRadius: '7px', padding: '7px 12px', cursor: 'pointer',
}
const cancelChooserStyle = {
  fontSize: '14px', fontWeight: 700, color: 'var(--text-muted)',
  background: 'transparent', border: 'none', cursor: 'pointer', padding: '4px 6px',
}
const hintActionStyle = {
  fontSize: '11.5px', fontWeight: 700, color: 'var(--text-secondary)',
  background: 'var(--bg-primary)', border: '1px solid var(--border)',
  borderRadius: '6px', padding: '4px 9px', cursor: 'pointer', whiteSpace: 'nowrap',
}
const hintDismissStyle = {
  fontSize: '14px', fontWeight: 700, color: 'var(--text-muted)',
  background: 'transparent', border: 'none', cursor: 'pointer', padding: '2px 4px',
}

export function CollapseHint({ onCollapseSessions, onCollapseRightPanel, onDismiss }) {
  return (
    <div style={{
      margin: '10px 22px 0', padding: '8px 12px', borderRadius: '6px',
      background: 'var(--bg-card)', border: '1px solid var(--border)',
      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      gap: '12px', fontSize: '12px', color: 'var(--text-secondary)', flexShrink: 0,
    }}>
      <span>Comparing side by side needs room — collapse a side panel for more space.</span>
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
        <button type="button" onClick={onCollapseSessions} style={hintActionStyle}>Hide sessions</button>
        <button type="button" onClick={onCollapseRightPanel} style={hintActionStyle}>Hide jobs &amp; discover</button>
        <button type="button" onClick={onDismiss} aria-label="Dismiss hint" style={hintDismissStyle}>×</button>
      </div>
    </div>
  )
}

function CompareControl({ compareMode, compareCount, filledCount, onStart, onCancelChoosing, onPickCount, onExit }) {
  if (compareMode === 'choosing-count') {
    return (
      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
        <span style={{ fontSize: '12px', color: 'var(--text-muted)', marginRight: '2px' }}>Compare how many?</span>
        {PANEL_COUNTS.map(n => (
          <button key={n} type="button" onClick={() => onPickCount(n)} style={countButtonStyle}>{n}</button>
        ))}
        <button type="button" onClick={onCancelChoosing} style={cancelChooserStyle} aria-label="Cancel compare">×</button>
      </div>
    )
  }

  if (compareMode === 'active') {
    return (
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
        <span style={{ fontSize: '12.5px', fontWeight: 700, color: 'var(--text-secondary)' }}>
          Comparing {filledCount} of {compareCount}
        </span>
        <button type="button" onClick={onExit} style={exitButtonStyle}>Exit compare</button>
      </div>
    )
  }

  return (
    <button type="button" onClick={onStart} style={compareButtonStyle}>
      Compare
    </button>
  )
}

export function HeaderRightControls({
  compareControlProps,
  rightPanelTab = null,
  onSelectRightPanelTab,
  hasRunningJobs = false,
}) {
  if (rightPanelTab === null) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0, paddingLeft: '16px' }}>
        <CompareControl {...compareControlProps} />
        <span style={{ width: '1px', height: '14px', background: 'var(--text-hint)', margin: '0 4px', flexShrink: 0 }} />
        <PanelControl
          tab={null}
          onSelectTab={onSelectRightPanelTab}
          hasRunningJobs={hasRunningJobs}
          style={{ width: '210px' }}
        />
      </div>
    )
  }

  return (
    <div style={{ display: 'flex', alignItems: 'center', flexShrink: 0, paddingLeft: '16px', marginRight: '-10px' }}>
      <CompareControl {...compareControlProps} />
    </div>
  )
}
