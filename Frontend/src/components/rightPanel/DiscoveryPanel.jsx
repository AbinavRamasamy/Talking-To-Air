import { useEffect, useState } from 'react'
import { debounce } from '../../utils/latestRequest.js'
import DatasetCard from './DatasetCard'
import DateWindowPicker from './DateWindowPicker'

const areaInputStyle = {
  minWidth: 0,
  height: '28px',
  fontSize: '11px',
  padding: '0 8px',
  border: '1px solid var(--border)',
  borderRadius: '7px',
  background: 'var(--bg-secondary)',
  color: 'var(--text-primary)',
  fontFamily: 'var(--font)',
  width: '100%',
  marginTop: '8px',
}

export default function DiscoveryPanel({ discovery, onRetrieve }) {
  const {
    query, setQuery,
    location, setLocation,
    timeRange, setTimeRange,
    results, loading, error,
    previews, coverages, granules, inventories,
    search: onSearch,
    preview: onPreview,
    checkCoverage: onCoverage,
    inspectGranules: onGranules,
    inspectVariables: onInspect,
  } = discovery
  // Each call hands over the onSearch of its own render, so the run that
  // fires uses the latest query rather than the one current at creation.
  const [researchForWindow] = useState(() => debounce((windowValue, search) => search(windowValue), 400))
  useEffect(() => () => researchForWindow.cancel(), [researchForWindow])

  return (
    <div style={{
      flex:          1,
      minHeight:     0,
      display:       'flex',
      flexDirection: 'column',
      overflow:      'hidden',
    }}>
      <div style={{ padding: '0 0 12px' }}>
        <div style={{ fontSize: '15px', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '2px' }}>
          Discover datasets
        </div>
        <div style={{ fontSize: '11.5px', color: 'var(--text-muted)' }}>
          Find the right data for your analysis.
        </div>

        <form
          onSubmit={event => { event.preventDefault(); onSearch() }}
          style={{ display: 'flex', gap: '6px', marginTop: '12px' }}
        >
          <input
            value={query}
            onChange={event => setQuery(event.target.value)}
            placeholder="soil moisture, formaldehyde…"
            style={{
              flex: 1, minWidth: 0, height: '32px', fontSize: '12px', padding: '0 10px',
              border: '1px solid var(--border)', borderRadius: '9px',
              background: 'var(--bg-secondary)', color: 'var(--text-primary)',
            }}
          />
          <button
            type="submit"
            style={{
              height: '32px', padding: '0 10px', fontSize: '12px', fontWeight: 700,
              border: 'none', borderRadius: '9px', background: 'var(--teal)',
              color: 'white', cursor: 'pointer', flexShrink: 0,
            }}
          >
            Search
          </button>
        </form>

        <input
          value={location}
          onChange={event => setLocation(event.target.value)}
          placeholder="New Jersey"
          aria-label="Area"
          style={areaInputStyle}
        />
        <DateWindowPicker
          value={timeRange}
          onChange={(next) => {
            setTimeRange(next)
            // Picking dates filters the results already on screen. Debounced:
            // typing a year emits a valid date per keystroke.
            if (query.trim() && results.length > 0) researchForWindow(next, onSearch)
          }}
        />
        <div style={{ fontSize: '10px', color: 'var(--text-hint)', marginTop: '4px' }}>
          Search shows datasets with data in this window. Quick-look, coverage checks, and Retrieve use this area and window.
        </div>
      </div>

      <div style={{ flex: 1, overflowY: 'auto', padding: '2px 0 10px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
        {loading && (
          <div style={{ padding: '4px 2px', color: 'var(--text-hint)', fontSize: '12px' }}>Searching…</div>
        )}
        {error && (
          <div style={{ color: 'var(--error)', fontSize: '12px', padding: '4px 2px' }}>{error}</div>
        )}
        {!loading && !error && results.length === 0 && (
          <div style={{ padding: '12px 6px', color: 'var(--text-hint)', fontSize: '12px', fontStyle: 'italic' }}>
            Search a phenomenon to browse datasets
          </div>
        )}
        {results.map(dataset => (
          <DatasetCard
            key={dataset.dataset_handle}
            dataset={dataset}
            location={location}
            timeRange={timeRange}
            preview={previews[dataset.dataset_handle]}
            coverage={coverages[dataset.dataset_handle]}
            granules={granules[dataset.dataset_handle]}
            inventory={inventories[dataset.dataset_handle]}
            onPreview={onPreview}
            onCoverage={onCoverage}
            onGranules={onGranules}
            onInspect={onInspect}
            onRetrieve={onRetrieve}
          />
        ))}
      </div>
    </div>
  )
}
