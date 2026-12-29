import { useState } from 'react'
import { apiFetch } from '../../utils/apiFetch.js'
import { formatUnits } from '../../utils/displayFormat.js'
import SciText from '../shared/SciText.jsx'
import { API_BASE } from '../../config.js'
import { downloadBlob, filenameFromDisposition, sanitizeFilename } from '../../utils/download.js'
import { TableArtifactMessage } from './TableArtifactPanel.jsx'

export { TableArtifactMessage }

const TYPE_LABEL = { map: 'Map', comparison: 'Comparison', timeseries: 'Time series' }

function TypeBadge({ type }) {
  return (
    <span style={{
      fontSize: '10px', fontWeight: 600, color: 'var(--text-muted)',
      textTransform: 'uppercase', letterSpacing: '0.04em',
      border: '1px solid var(--border)', borderRadius: '4px', padding: '2px 6px',
    }}>
      {TYPE_LABEL[type] || type}
    </span>
  )
}

function ExportButtons({ artifactId, title }) {
  const [state, setState] = useState('')

  async function download(format) {
    setState('downloading')
    try {
      const response = await apiFetch(`${API_BASE}/chart/${artifactId}/export.${format}`)
      if (!response.ok) throw new Error(`HTTP ${response.status}`)
      const blob = await response.blob()
      const filename = filenameFromDisposition(
        response.headers.get('content-disposition'),
        `${sanitizeFilename(title, 'artifact', { keepUnderscore: true })}.${format}`,
      )
      downloadBlob(filename, blob)
      setState('')
    } catch (err) {
      setState(err.message || 'Export failed')
    }
  }

  const buttonStyle = {
    border: '1px solid var(--border)', borderRadius: '6px', background: 'var(--bg-secondary)',
    color: 'var(--text-secondary)', padding: '5px 9px', fontSize: '11px', cursor: 'pointer',
  }

  return (
    <div style={{ display: 'flex', gap: '6px', flexShrink: 0 }}>
      <button type="button" onClick={() => download('csv')} disabled={state === 'downloading'} style={buttonStyle}>CSV</button>
      <button type="button" onClick={() => download('png')} disabled={state === 'downloading'} style={buttonStyle}>PNG</button>
      {state && state !== 'downloading' && (
        <span style={{ fontSize: '11px', color: 'var(--danger, #b42318)' }}>{state}</span>
      )}
    </div>
  )
}

function CardShell({ artifact, children }) {
  return (
    <div style={{
      border: '1px solid var(--border)', borderRadius: '8px', margin: '12px 0',
      background: 'var(--bg-primary)', overflow: 'hidden',
    }}>
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px',
        padding: '10px 12px', borderBottom: '1px solid var(--border)',
      }}>
        <div style={{ minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '2px' }}>
            <TypeBadge type={artifact.type} />
            <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)' }}>
              {artifact.title || 'Artifact'}
            </span>
          </div>
          {artifact.row_count ? (
            <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
              {artifact.row_count.toLocaleString()} rows
            </div>
          ) : null}
        </div>
        <ExportButtons artifactId={artifact.id} title={artifact.title || artifact.id} />
      </div>
      <div style={{ padding: '10px 12px', fontSize: '12px', color: 'var(--text-secondary)' }}>
        {children}
      </div>
    </div>
  )
}

export function MetaRow({ label, value }) {
  if (value === null || value === undefined || value === '') return null
  return (
    <div style={{ display: 'flex', gap: '6px', marginBottom: '4px' }}>
      <span style={{ color: 'var(--text-muted)', flexShrink: 0 }}>{label}:</span>
      <span style={{ overflowWrap: 'anywhere' }}><SciText>{value}</SciText></span>
    </div>
  )
}

function MapArtifactCard({ artifact }) {
  const meta = artifact.metadata || {}
  return (
    <CardShell artifact={artifact}>
      <MetaRow label="Variable" value={meta.variable} />
      <MetaRow label="Units" value={formatUnits(meta.units)} />
      <MetaRow label="Bounding box" value={meta.bbox?.map(v => Number(v).toFixed(2)).join(', ')} />
      <MetaRow label="Color range" value={meta.colorbar ? `${meta.colorbar.vmin} to ${meta.colorbar.vmax}` : null} />
      <MetaRow label="Source handles" value={meta.source_handles?.join(', ')} />
    </CardShell>
  )
}

function ProfileArtifactCard({ artifact }) {
  const meta = artifact.metadata || {}
  return (
    <CardShell artifact={artifact}>
      <MetaRow label="Variable" value={meta.variable} />
      <MetaRow label="Units" value={formatUnits(meta.units)} />
      <MetaRow label="Layers" value={meta.layer_count} />
      <MetaRow
        label="Vertical axis"
        value={meta.vertical_axis && `${meta.vertical_axis}${meta.vertical_units ? ` (${formatUnits(meta.vertical_units)})` : ''}`}
      />
      <MetaRow label="Layer order" value={meta.layer_order} />
      <MetaRow label="Source handles" value={meta.source_handles?.join(', ')} />
    </CardShell>
  )
}

function ComparisonArtifactCard({ artifact }) {
  const meta = artifact.metadata || {}
  return (
    <CardShell artifact={artifact}>
      <MetaRow label="Mode" value={meta.mode} />
      <MetaRow label="Panels" value={(meta.panels || []).map(p => p.title || p.handle).join(', ')} />
      <MetaRow label="Source handles" value={meta.source_handles?.join(', ')} />
    </CardShell>
  )
}

function TimeseriesArtifactCard({ artifact }) {
  const meta = artifact.metadata || {}
  return (
    <CardShell artifact={artifact}>
      <MetaRow
        label="Series"
        value={(meta.series || [])
          .map(s => s.station_id ? `${s.label} (${s.source_kind}, ${s.station_id})` : `${s.label} (${s.source_kind})`)
          .join('; ')}
      />
      <MetaRow label="Source handles" value={meta.source_handles?.join(', ')} />
    </CardShell>
  )
}

export default function ArtifactMessage({ artifact }) {
  if (!artifact) return null
  switch (artifact.type) {
    case 'table': return <TableArtifactMessage artifact={artifact} />
    case 'map': return <MapArtifactCard artifact={artifact} />
    case 'comparison': return <ComparisonArtifactCard artifact={artifact} />
    case 'timeseries': return <TimeseriesArtifactCard artifact={artifact} />
    case 'profile': return <ProfileArtifactCard artifact={artifact} />
    default: return null
  }
}
