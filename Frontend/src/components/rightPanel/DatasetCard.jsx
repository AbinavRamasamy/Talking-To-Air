import VariableInventory from './VariableInventory'

const actionButtonStyle = {
  fontSize: '11px',
  padding: '4px 10px',
  borderRadius: '6px',
  border: '1px solid var(--border)',
  background: 'transparent',
  color: 'var(--text-secondary)',
  cursor: 'pointer',
}

function AsyncStatusNotice({ state, loadingText }) {
  if (state?.loading) return <div style={{ fontSize: '11px', color: 'var(--text-hint)' }}>{loadingText}</div>
  if (state?.error) return <div style={{ fontSize: '11px', color: 'var(--error)' }}>{state.error}</div>
  return null
}

function GranulesTable({ granules }) {
  return (
    <table style={{ width: '100%', fontSize: '11px', borderCollapse: 'collapse', color: 'var(--text-secondary)' }}>
      <thead>
        <tr style={{ textAlign: 'left', color: 'var(--text-hint)' }}>
          <th style={{ fontWeight: 500, paddingBottom: '2px' }}>Timestamp</th>
          <th style={{ fontWeight: 500, paddingBottom: '2px' }}>Size</th>
        </tr>
      </thead>
      <tbody>
        {granules.map((granule, index) => (
          <tr key={granule.granule_ur || index}>
            <td style={{ padding: '2px 6px 2px 0' }}>{granule.time_start || '—'}</td>
            <td style={{ padding: '2px 0' }}>
              {typeof granule.size_mb === 'number' ? `${granule.size_mb.toFixed(1)} MB` : '—'}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

export default function DatasetCard({
  dataset, location, timeRange, preview, coverage, granules, inventory,
  onPreview, onCoverage, onGranules, onInspect, onRetrieve,
}) {
  const handle = dataset.dataset_handle
  // Retrieve turns into the same chat message the agent parses for its time
  // range (App.jsx::handleRetrieve) — an empty window silently drops the
  // date instead of validating it, which is exactly how a retrieval ends up
  // defaulting to "now". Gate it the same way checkCoverage/inspectGranules
  // already require an area + window before calling out.
  const canRetrieve = location.trim() && timeRange.trim()

  const actions = [
    { label: 'Quick-look', handler: () => onPreview(handle) },
    { label: 'Check coverage', handler: () => onCoverage(handle) },
    { label: 'Granules', handler: () => onGranules(handle) },
    { label: 'Variables', handler: () => onInspect(handle) },
  ]

  return (
    <div style={{
      padding:       '10px 12px',
      borderRadius:  '10px',
      background:    'var(--bg-card)',
      boxShadow:     'var(--shadow-sm)',
      display:       'flex',
      flexDirection: 'column',
      gap:           '6px',
    }}>
      <div style={{ fontSize: '13px', fontWeight: 500, color: 'var(--text-primary)' }}>
        {dataset.summary || handle}
      </div>

      {Array.isArray(dataset.variables) && dataset.variables.length > 0 && (
        <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
          Variables: {dataset.variables.join(', ')}
        </div>
      )}
      <div style={{ fontSize: '11px', color: 'var(--text-hint)', display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
        {dataset.short_name && <span>{dataset.short_name}</span>}
        {dataset.processing_level && <span>L{dataset.processing_level}</span>}
        {dataset.version && <span>v{dataset.version}</span>}
        {dataset.temporal_extent && <span>{dataset.temporal_extent}</span>}
        {dataset.provider && <span>{dataset.provider}</span>}
      </div>

      <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
        {actions.map(action => (
          <button key={action.label} onClick={action.handler} style={actionButtonStyle}>
            {action.label}
          </button>
        ))}
        <button
          onClick={() => onRetrieve(dataset, location, timeRange)}
          disabled={!canRetrieve}
          title={canRetrieve ? undefined : 'Set an area and time window above first.'}
          style={{
            fontSize: '11px', padding: '4px 10px', borderRadius: '6px',
            border: 'none', background: canRetrieve ? 'var(--teal)' : 'var(--border)',
            color: canRetrieve ? 'white' : 'var(--text-hint)',
            cursor: canRetrieve ? 'pointer' : 'not-allowed',
          }}
        >
          Retrieve
        </button>
      </div>

      <AsyncStatusNotice state={preview} loadingText="Loading quick-look…" />
      {preview && !preview.loading && !preview.error && preview.has_gibs_layer === false && (
        <div style={{ fontSize: '11px', color: 'var(--text-muted)', fontStyle: 'italic' }}>
          {preview.message || 'No browse layer available for this dataset.'}
        </div>
      )}
      {preview && !preview.loading && !preview.error && preview.gibs_url && (
        <img
          src={preview.gibs_url}
          alt={`GIBS quick-look for ${handle}`}
          style={{ width: '100%', borderRadius: '6px', border: '1px solid var(--border)' }}
        />
      )}

      <AsyncStatusNotice state={coverage} loadingText="Checking coverage…" />
      {coverage && !coverage.loading && !coverage.error && coverage.covered !== undefined && (
        <div style={{ fontSize: '11px', color: coverage.covered ? 'var(--teal-text)' : 'var(--error)' }}>
          {coverage.covered
            ? `Data available${typeof coverage.granule_count === 'number' ? ` — ${coverage.granule_count} granules` : ''}`
            : 'No data for this area/window'}
        </div>
      )}

      <AsyncStatusNotice state={granules} loadingText="Listing granules…" />
      {granules && !granules.loading && !granules.error && granules.note && (
        <div style={{ fontSize: '11px', color: 'var(--text-muted)', fontStyle: 'italic' }}>
          {granules.note.message}
        </div>
      )}
      {granules && !granules.loading && !granules.error && Array.isArray(granules.granules) && granules.granules.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
          <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
            First {granules.limit_applied} — {granules.count} granule{granules.count === 1 ? '' : 's'}, {granules.total_size_mb.toFixed(1)} MB total
          </div>
          <GranulesTable granules={granules.granules} />
        </div>
      )}

      <AsyncStatusNotice state={inventory} loadingText="Loading variables…" />
      {inventory && !inventory.loading && !inventory.error && (
        <div style={{ borderTop: '1px solid var(--border)', paddingTop: '8px', marginTop: '2px' }}>
          <VariableInventory inventory={inventory.inventory} />
        </div>
      )}
    </div>
  )
}
