import { useEffect, useMemo, useState } from 'react'
import { API_BASE } from '../../config.js'
import { apiFetch } from '../../utils/apiFetch.js'
import {
  groundValidationDetailsFields,
  groundValidationOverviewFields,
  rawArtifactMetadataJson,
  tableDetailsFields,
  tableOverviewFields,
} from '../../utils/artifactMetadataDisplay'
import { formatUnits, formatStatValue } from '../../utils/displayFormat.js'
import { downloadBlob, filenameFromDisposition } from '../../utils/download.js'
import { evidenceRows } from '../../utils/evidenceSummary'
import { formatFrameQaRate, statsForStop } from '../../utils/frameStats.js'
import {
  formatQaPassRate,
  regionOriginNote,
  regionTypeNote,
  resolveMasking,
  resolveRegionFidelity,
} from '../../utils/maskingProvenance'
import {
  NOT_AVAILABLE,
  fmt,
  qaMethodologyFields,
  rawMetadataJson,
  reproducibilityFields,
  reproducibilityQuery,
  spatialFields,
  temporalFields,
  variableDefinitionFields,
} from '../../utils/metadataDisplay'
import { copyToClipboard, smallButtonStyle } from '../../utils/metadataUiHelpers.js'
import SciText from '../shared/SciText.jsx'
import StatCard from '../shared/StatCard.jsx'
import ArtifactMessage from './ArtifactMessage'
import { MetadataOverview } from './MetadataOverview.jsx'
import { MetaField } from './metadataPrimitives.jsx'

const VALID_BASIS = {
  'analyzed-region': 'finite cells in the analyzed region',
  'rendered-grid': 'finite cells in the rendered grid',
  series: 'time steps carrying a value',
}
const COUNT_BASIS = {
  'analyzed-region': 'observations in the analyzed region',
  'rendered-grid': 'cells in the rendered grid, not observations',
  series: 'time steps',
}

const subBoxStyle = {
  background: 'var(--bg-secondary)', border: '1px solid var(--border)',
  borderRadius: '10px', padding: '11px 13px',
}

const metaViewButtonStyle = (active) => ({
  fontSize: '12px', fontWeight: 700,
  color: active ? 'var(--text-primary)' : 'var(--text-muted)',
  background: active ? 'var(--bg-secondary)' : 'transparent',
  border: '1px solid var(--border)', borderRadius: '7px',
  padding: '5px 11px', cursor: 'pointer',
})

function SummaryBox({ label, value }) {
  return (
    <div style={subBoxStyle}>
      <div style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '5px' }}>{label}</div>
      <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)' }}>{fmt(value)}</div>
    </div>
  )
}

function SubTabBar({ view, onSelect }) {
  return (
    <div style={{ display: 'flex', gap: '6px' }}>
      <button type="button" onClick={() => onSelect('overview')} style={metaViewButtonStyle(view === 'overview')}>Overview</button>
      <button type="button" onClick={() => onSelect('details')} style={metaViewButtonStyle(view === 'details')}>Details</button>
    </div>
  )
}

// `masking` is optional: StatisticsTab hoists one resolveMasking(chart) so
// both read the identical object; standalone callers omit it.
function MaskingDisclosure({ chart, masking: hoistedMasking }) {
  const ownMasking = useMemo(() => resolveMasking(chart), [chart])
  const masking = hoistedMasking !== undefined ? hoistedMasking : ownMasking
  const region = useMemo(() => resolveRegionFidelity(chart), [chart])
  const passRate = formatQaPassRate(masking)
  if (!masking && !region) return null
  return (
    <div style={subBoxStyle}>
      {masking && (
        <>
          <div style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '5px' }}>
            QA-flag masking
          </div>
          <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)' }}>
            {masking.qaStatus}{passRate !== null && ` — ${passRate} of checked pixels passed`}
          </div>
          {masking.qaSource && (
            <div style={{ fontSize: '11.5px', color: 'var(--text-secondary)', marginTop: '4px' }}>
              Source: {masking.qaSource}
            </div>
          )}
          {masking.qaNote && (
            <div style={{ fontSize: '11.5px', color: 'var(--text-secondary)', marginTop: '4px', lineHeight: 1.45 }}>
              {masking.qaNote}
            </div>
          )}
        </>
      )}
      {region && (
        <div style={{ marginTop: masking ? '9px' : 0 }}>
          <div style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '5px' }}>
            Region fidelity
          </div>
          <div style={{ fontSize: '11.5px', color: 'var(--text-secondary)', lineHeight: 1.45 }}>
            {region.displayName ? <strong>{region.displayName}</strong> : 'Region'}{' '}
            {regionTypeNote(region.regionType)}
            {regionOriginNote(region.regionOrigin) && ` — ${regionOriginNote(region.regionOrigin)}`}
          </div>
        </div>
      )}
    </div>
  )
}

function EvidenceSection({ chart }) {
  const rows = useMemo(() => evidenceRows(chart), [chart])
  if (!rows.length) return null
  return (
    <div style={subBoxStyle}>
      <div style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '8px' }}>
        Supporting information
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '9px' }}>
        {rows.map(row => (
          <div key={row.key} style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: '12px' }}>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: '12.5px', fontWeight: 700, color: 'var(--text-primary)', overflowWrap: 'anywhere' }}>
                {row.label}
              </div>
              {row.coverageText && (
                <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '2px' }}>
                  {row.coverageText}
                </div>
              )}
            </div>
            <div style={{ fontSize: '13px', fontWeight: 800, fontFamily: 'var(--font-mono)', color: 'var(--text-primary)', whiteSpace: 'nowrap', textAlign: 'right' }}>
              <SciText>{row.valueText}</SciText>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

function qaPassRateCard(masking) {
  if (!masking) return null
  const rate = formatQaPassRate(masking)
  const checked = masking.qaCheckedPixels
  if (rate === null) {
    if (checked === 0) return { value: '—', subtitle: 'No retrievable pixels to check' }
    return { value: 'Not applied', subtitle: masking.qaStatus }
  }
  const parts = [`of ${checked?.toLocaleString() ?? '—'} checked pixels`]
  if (masking.qaFlagMissingPixels) {
    parts.push(`${masking.qaFlagMissingPixels.toLocaleString()} had no usable flag`)
  }
  return { value: rate, subtitle: parts.join(' · ') }
}

function framePassRateCard(stop) {
  const rate = formatFrameQaRate(stop?.qaPassRate)
  if (rate === null) return { value: 'Not applied', subtitle: 'QA never ran on this interval' }
  return { value: rate, subtitle: 'of the checkable area in this interval' }
}

export function StatisticsTab({ chart, stop, statistic = 'mean' }) {
  const stats = useMemo(() => statsForStop(chart, stop, statistic), [chart, stop, statistic])
  const masking = useMemo(() => resolveMasking(chart), [chart])
  const isInterval = stop?.kind === 'interval'
  const passRate = isInterval ? framePassRateCard(stop) : qaPassRateCard(masking)
  if (!stats) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        <div style={{ padding: '24px', color: 'var(--text-muted)', fontSize: '13px' }}>No numeric values available for this output.</div>
        <MaskingDisclosure chart={chart} masking={masking} />
        <EvidenceSection chart={chart} />
      </div>
    )
  }
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
      {isInterval && (
        <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-secondary)' }}>
          {stats.scope} — one interval of {chart.frames?.cadence || 'the'} cadence, not the period aggregate
        </div>
      )}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '10px' }}>
        <StatCard label="Mean" value={formatStatValue(stats.mean, stats.units)} subtitle={stats.fieldNote} />
        <StatCard label="Max" value={formatStatValue(stats.max, stats.units)} subtitle={stats.fieldNote} />
        <StatCard label="Min" value={formatStatValue(stats.min, stats.units)} subtitle={stats.fieldNote} />
        <StatCard label="Valid values" value={`${stats.validPct.toFixed(1)}%`} subtitle={VALID_BASIS[stats.basis] || VALID_BASIS['rendered-grid']} />
        {passRate && <StatCard label="QA pass rate" value={passRate.value} subtitle={passRate.subtitle} />}
        <StatCard label="Sample count" value={stats.count.toLocaleString()} subtitle={COUNT_BASIS[stats.basis] || COUNT_BASIS['rendered-grid']} />
      </div>
      <MaskingDisclosure chart={chart} masking={masking} />
      <EvidenceSection chart={chart} />
    </div>
  )
}

function DetailsSection({ title, children }) {
  return (
    <details style={{
      background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: '10px',
    }}>
      <summary style={{
        fontSize: '12px', fontWeight: 700, color: 'var(--text-primary)',
        padding: '11px 13px', cursor: 'pointer', listStyle: 'none',
      }}>
        {title}
      </summary>
      <div style={{ padding: '0 13px 13px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
        {children}
      </div>
    </details>
  )
}

function RawJsonSection({ data }) {
  return (
    <DetailsSection title="Raw JSON">
      <pre style={{
        fontSize: '10.5px', overflow: 'auto', maxHeight: '260px',
        background: 'var(--bg-secondary)', padding: '8px', borderRadius: '6px', margin: 0,
      }}>
        {JSON.stringify(data, null, 2)}
      </pre>
    </DetailsSection>
  )
}

function SpatialSection({ chart }) {
  const { regionName, bbox } = spatialFields(chart)
  return (
    <>
      <MetaField label="Region" value={regionName} />
      <MetaField label="Bounding box" value={bbox} />
    </>
  )
}

function TemporalSection({ chart }) {
  const { dateRange, cadence, dates } = temporalFields(chart)
  return (
    <>
      <MetaField label="Date Range" value={dateRange} />
      <MetaField label="Cadence" value={cadence} />
      <div>
        <div style={{ fontSize: '10px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: '4px' }}>
          Granule dates
        </div>
        {dates.length ? (
          <div style={{ maxHeight: '140px', overflow: 'auto', fontSize: '11px', lineHeight: 1.5, color: 'var(--text-secondary)' }}>
            {dates.map((date, i) => <div key={`${date}-${i}`}>{date}</div>)}
          </div>
        ) : (
          <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{NOT_AVAILABLE}</div>
        )}
      </div>
    </>
  )
}

function ProvenanceSection({ chart }) {
  const {
    qualityFlagVar, qaGoodValues, qaBadValues, fillValueSource, validRangeSource,
    qaPassRate, qaPassRateBasis,
  } = qaMethodologyFields(chart)
  return (
    <>
      <MetaField label="Quality flag variable" value={qualityFlagVar} />
      <MetaField label="QA good values" value={qaGoodValues ? JSON.stringify(qaGoodValues) : null} />
      <MetaField label="QA bad values" value={qaBadValues ? JSON.stringify(qaBadValues) : null} />
      <MetaField label="QA pass rate" value={qaPassRate} />
      <MetaField label="QA pass rate basis" value={qaPassRateBasis} />
      <MetaField label="Fill-value source" value={fillValueSource} />
      <MetaField label="Valid-range source" value={validRangeSource} />
    </>
  )
}

function VariableDefinitionSection({ chart }) {
  const { longName, units, advisoryNotes, validRange, maskNote } = variableDefinitionFields(chart)
  return (
    <>
      <MetaField label="Long name" value={longName} />
      <MetaField label="Units" value={formatUnits(units)} />
      <MetaField label="Advisory notes" value={advisoryNotes} />
      <MetaField label="Valid range" value={validRange} />
      <MetaField label="Mask note" value={maskNote} />
    </>
  )
}

function ReproducibilitySection({ chart }) {
  const [copyState, setCopyState] = useState('')
  const { dataset, startDate, endDate, bbox, aggregation, sourceHandles } = reproducibilityFields(chart)
  const handleCopy = () => {
    copyToClipboard(JSON.stringify(reproducibilityQuery(chart), null, 2), setCopyState)
  }
  return (
    <>
      <MetaField label="Dataset" value={dataset} />
      <MetaField label="Start date" value={startDate} />
      <MetaField label="End date" value={endDate} />
      <MetaField label="Bounding box" value={bbox} />
      <MetaField label="Aggregation" value={aggregation} />
      <MetaField label="Source handles" value={sourceHandles} />
      <button type="button" onClick={handleCopy} style={{ ...smallButtonStyle, alignSelf: 'flex-start' }}>
        {copyState || 'Copy query'}
      </button>
    </>
  )
}

function MetadataDetails({ chart }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
      <DetailsSection title="Spatial"><SpatialSection chart={chart} /></DetailsSection>
      <DetailsSection title="Temporal"><TemporalSection chart={chart} /></DetailsSection>
      <DetailsSection title="Provenance"><ProvenanceSection chart={chart} /></DetailsSection>
      <DetailsSection title="Variable Definition"><VariableDefinitionSection chart={chart} /></DetailsSection>
      <DetailsSection title="Reproducibility"><ReproducibilitySection chart={chart} /></DetailsSection>
      <RawJsonSection data={rawMetadataJson(chart)} />
    </div>
  )
}

function useTableColumnsPreview(artifact) {
  const [state, setState] = useState({ page: null, status: 'loading' })
  useEffect(() => {
    if (!artifact?.id || artifact.type !== 'table') return undefined
    let cancelled = false
    apiFetch(`${API_BASE}/artifacts/${artifact.id}?offset=0&limit=1`)
      .then(response => (response.ok ? response.json() : Promise.reject(new Error(`HTTP ${response.status}`))))
      .then(page => { if (!cancelled) setState({ page, status: 'ready' }) })
      .catch(() => { if (!cancelled) setState({ page: null, status: 'failed' }) })
    return () => { cancelled = true }
  }, [artifact?.id, artifact?.type])
  return state
}

function TableMetadataOverview({ artifact, page, status }) {
  const fields = tableOverviewFields(artifact, page)
  const loadingOr = (value) => (status === 'loading' ? '…' : fmt(value))
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
      <div>
        <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '8px' }}>
          This table
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '10px' }}>
          <StatCard label="Rows" value={loadingOr(fields.rowCount?.toLocaleString?.() ?? fields.rowCount)} />
          <StatCard label="Columns" value={loadingOr(fields.columnCount)} />
        </div>
      </div>
      <SummaryBox label="Source dataset" value={fields.sourceDataset} />
    </div>
  )
}

function TableCsvExport({ artifact }) {
  const [state, setState] = useState('')
  async function downloadCsv() {
    setState('downloading')
    try {
      const response = await apiFetch(`${API_BASE}/artifacts/${artifact.id}/csv`)
      if (!response.ok) throw new Error(`HTTP ${response.status}`)
      const blob = await response.blob()
      const filename = filenameFromDisposition(response.headers.get('content-disposition'), `${artifact.title || artifact.id}.csv`)
      downloadBlob(filename, blob)
      setState('')
    } catch (err) {
      setState(err.message || 'Export failed')
    }
  }
  return (
    <button type="button" onClick={downloadCsv} disabled={state === 'downloading'} style={smallButtonStyle}>
      {state === 'downloading' ? 'Exporting…' : (state || 'Download CSV')}
    </button>
  )
}

function TableMetadataDetails({ artifact, page, status }) {
  const { columns } = tableDetailsFields(artifact, page)
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
      <DetailsSection title="Columns">
        {status === 'loading' ? (
          <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Loading…</div>
        ) : columns.length ? (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
            {columns.map(col => (
              <span key={col} style={{
                fontSize: '11px', fontFamily: 'var(--font-mono)',
                background: 'var(--bg-secondary)', border: '1px solid var(--border)',
                borderRadius: '6px', padding: '3px 8px', color: 'var(--text-primary)',
              }}>
                {col}
              </span>
            ))}
          </div>
        ) : (
          <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{NOT_AVAILABLE}</div>
        )}
      </DetailsSection>
      <DetailsSection title="Export">
        <TableCsvExport artifact={artifact} />
      </DetailsSection>
      <RawJsonSection data={rawArtifactMetadataJson(artifact)} />
    </div>
  )
}

function GroundValidationOverview({ artifact }) {
  const fields = groundValidationOverviewFields(artifact)
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
      <div>
        <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '8px' }}>
          This comparison
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '10px' }}>
          <MetaField label="Satellite variable" value={fields.satelliteVariable} />
          <MetaField label="Ground station(s)" value={fields.groundStations} />
        </div>
      </div>
      <SummaryBox label="Correlation / coverage" value={fields.correlationSummary} />
      <SummaryBox label="Data quality" value={fields.qaStatus} />
    </div>
  )
}

function GroundValidationDetails({ artifact }) {
  const fields = groundValidationDetailsFields(artifact)
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
      <DetailsSection title="Series">
        {fields.series.length ? fields.series.map((s, i) => (
          <MetaField key={i} label={s.source_kind} value={s.station_id ? `${s.label} (${s.station_id})` : s.label} />
        )) : <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{NOT_AVAILABLE}</div>}
      </DetailsSection>
      {fields.exceedanceDates?.length ? (
        <DetailsSection title="Exceedance dates">
          <div style={{ maxHeight: '140px', overflow: 'auto', fontSize: '11px', lineHeight: 1.5, color: 'var(--text-secondary)' }}>
            {fields.exceedanceDates.map(date => <div key={date}>{date}</div>)}
          </div>
        </DetailsSection>
      ) : fields.stats ? (
        <DetailsSection title="Correlation methodology">
          <MetaField label="Pearson r" value={fields.stats.r != null ? fields.stats.r.toFixed(3) : null} />
          <MetaField label="N paired days" value={fields.stats.n} />
          <MetaField label="Coverage fraction" value={fields.stats.coverage_fraction != null ? `${(fields.stats.coverage_fraction * 100).toFixed(1)}%` : null} />
        </DetailsSection>
      ) : null}
      <MetaField label="Source handles" value={fields.sourceHandles} />
      <RawJsonSection data={rawArtifactMetadataJson(artifact)} />
    </div>
  )
}

export function MetadataTab({ chart, artifact, onViewStatistics }) {
  const [view, setView] = useState('overview')
  const { page: tablePage, status: tablePageStatus } = useTableColumnsPreview(artifact)
  if (chart) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
        <SubTabBar view={view} onSelect={setView} />
        {view === 'overview'
          ? <MetadataOverview chart={chart} onViewStatistics={onViewStatistics} />
          : <MetadataDetails chart={chart} />}
      </div>
    )
  }
  if (artifact?.type === 'table' || artifact?.type === 'timeseries') {
    const isTable = artifact.type === 'table'
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
        <SubTabBar view={view} onSelect={setView} />
        {isTable
          ? (view === 'overview'
            ? <TableMetadataOverview artifact={artifact} page={tablePage} status={tablePageStatus} />
            : <TableMetadataDetails artifact={artifact} page={tablePage} status={tablePageStatus} />)
          : (view === 'overview'
            ? <GroundValidationOverview artifact={artifact} />
            : <GroundValidationDetails artifact={artifact} />)}
      </div>
    )
  }
  if (artifact) {
    // Remaining artifact types render through CardShell and its ExportButtons;
    // apiFetch attaches the current session at request time.
    return <ArtifactMessage artifact={artifact} />
  }
  return null
}
