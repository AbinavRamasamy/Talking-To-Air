import { useEffect, useMemo, useState } from 'react'
import { API_BASE } from '../../config.js'
import { apiFetch } from '../../utils/apiFetch.js'
import { sortArtifactRows } from '../../utils/artifactTable'
import { downloadBlob, filenameFromDisposition, sanitizeFilename } from '../../utils/download.js'

const PAGE_SIZE = 100

function formatCell(value) {
  if (value === null || value === undefined) return ''
  if (Array.isArray(value)) return value.join(', ')
  if (typeof value === 'object') return JSON.stringify(value)
  return String(value)
}

function pagerStyle(enabled) {
  return {
    border: '1px solid var(--border)',
    borderRadius: '6px',
    background: enabled ? 'var(--bg-secondary)' : 'transparent',
    color: enabled ? 'var(--text-secondary)' : 'var(--text-muted)',
    padding: '5px 9px',
    fontSize: '12px',
    cursor: enabled ? 'pointer' : 'default',
  }
}

export function TableArtifactMessage({ artifact }) {
  const [page, setPage] = useState({ columns: [], rows: [], total_rows: artifact?.row_count || 0, offset: 0, limit: PAGE_SIZE })
  const [offset, setOffset] = useState(0)
  const [sort, setSort] = useState({ column: null, direction: 'asc' })
  const [status, setStatus] = useState('loading')
  const [error, setError] = useState('')
  const [exportState, setExportState] = useState('')

  useEffect(() => {
    if (!artifact?.id || artifact.type !== 'table') return undefined
    let cancelled = false
    async function loadPage() {
      setStatus('loading')
      setError('')
      try {
        const ids = artifact.merged_ids?.length ? artifact.merged_ids : [artifact.id]
        if (ids.length === 1) {
          const response = await apiFetch(`${API_BASE}/artifacts/${artifact.id}?offset=${offset}&limit=${PAGE_SIZE}`)
          if (!response.ok) throw new Error(`HTTP ${response.status}`)
          const data = await response.json()
          if (!cancelled) {
            setPage(data)
            setStatus('ready')
          }
        } else {
          const results = await Promise.all(
            ids.map(id =>
              apiFetch(`${API_BASE}/artifacts/${id}?offset=0&limit=500`).then(r => {
                if (!r.ok) throw new Error(`HTTP ${r.status}`)
                return r.json()
              })
            )
          )
          if (!cancelled) {
            const combinedColumns = []
            for (const res of results) {
              for (const col of res.columns || []) {
                if (!combinedColumns.includes(col)) combinedColumns.push(col)
              }
            }
            const allRows = results.flatMap(res => res.rows || [])
            setPage({
              id: artifact.id,
              columns: combinedColumns,
              rows: allRows.slice(offset, offset + PAGE_SIZE),
              total_rows: allRows.length,
              offset,
              limit: PAGE_SIZE,
            })
            setStatus('ready')
          }
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message || 'Unable to load table')
          setStatus('failed')
        }
      }
    }
    loadPage()
    return () => { cancelled = true }
  }, [artifact?.id, artifact?.type, artifact?.merged_ids, offset])

  const visibleColumns = useMemo(() => (
    page.columns?.length ? page.columns : Object.keys(page.rows?.[0] || {})
  ), [page.columns, page.rows])

  const visibleRows = useMemo(() => {
    const rows = [...(page.rows || [])]
    if (!sort.column) return rows
    return sortArtifactRows(rows, sort.column, sort.direction)
  }, [page.rows, sort])

  const totalRows = page.total_rows ?? artifact.row_count ?? 0
  const pageStart = totalRows ? offset + 1 : 0
  const pageEnd = Math.min(offset + (page.rows?.length || 0), totalRows)
  const canPrev = offset > 0
  const canNext = offset + PAGE_SIZE < totalRows

  async function downloadCsv() {
    setExportState('downloading')
    try {
      const response = await apiFetch(`${API_BASE}/artifacts/${artifact.id}/csv`)
      if (!response.ok) throw new Error(`HTTP ${response.status}`)
      const blob = await response.blob()
      const filename = filenameFromDisposition(
        response.headers.get('content-disposition'),
        `${sanitizeFilename(artifact.title || artifact.id, 'artifact', { keepUnderscore: true })}.csv`,
      )
      downloadBlob(filename, blob)
      setExportState('')
    } catch (err) {
      setExportState(err.message || 'Export failed')
    }
  }

  if (!artifact || artifact.type !== 'table') return null

  function toggleSort(column) {
    setSort(current => (
      current.column === column
        ? { column, direction: current.direction === 'asc' ? 'desc' : 'asc' }
        : { column, direction: 'asc' }
    ))
  }

  return (
    <div style={{ border: '1px solid var(--border)', borderRadius: '8px', overflow: 'hidden', margin: '12px 0', background: 'var(--bg-primary)' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', padding: '10px 12px', borderBottom: '1px solid var(--border)' }}>
        <div style={{ minWidth: 0 }}>
          <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)' }}>
            {artifact.title || 'Table'}
          </div>
          <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '2px' }}>
            {totalRows.toLocaleString()} rows
          </div>
        </div>
        <button
          type="button"
          onClick={downloadCsv}
          disabled={exportState === 'downloading'}
          style={{
            border: '1px solid var(--border)', borderRadius: '6px', background: 'var(--bg-secondary)',
            color: 'var(--text-secondary)', padding: '6px 10px', fontSize: '12px', cursor: 'pointer', flexShrink: 0,
          }}
        >
          {exportState === 'downloading' ? 'Exporting' : 'CSV'}
        </button>
      </div>

      {status === 'failed' ? (
        <div style={{ padding: '12px', fontSize: '12px', color: 'var(--danger, #b42318)' }}>{error}</div>
      ) : (
        <>
          <div style={{ overflow: 'auto', maxHeight: '420px' }}>
            <table style={{ borderCollapse: 'collapse', width: '100%', fontSize: '12px' }}>
              <thead>
                <tr>
                  {visibleColumns.map(column => (
                    <th key={column} onClick={() => toggleSort(column)} style={{
                      position: 'sticky', top: 0, background: 'var(--bg-secondary)',
                      borderBottom: '1px solid var(--border)', color: 'var(--text-secondary)',
                      fontWeight: 600, padding: '7px 10px', textAlign: 'left',
                      whiteSpace: 'nowrap', cursor: 'pointer', userSelect: 'none',
                    }}>
                      {column}{sort.column === column ? ` ${sort.direction}` : ''}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {status === 'loading' ? (
                  <tr>
                    <td colSpan={Math.max(visibleColumns.length, 1)} style={{ padding: '12px', color: 'var(--text-muted)' }}>
                      Loading table...
                    </td>
                  </tr>
                ) : visibleRows.map((row, rowIndex) => (
                  <tr key={`${offset}-${rowIndex}`}>
                    {visibleColumns.map(column => (
                      <td key={column} style={{ borderBottom: '1px solid var(--border)', padding: '7px 10px', color: 'var(--text-primary)', whiteSpace: 'nowrap' }}>
                        {formatCell(row[column])}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div style={{
            display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px',
            padding: '9px 12px', borderTop: '1px solid var(--border)', fontSize: '12px', color: 'var(--text-muted)',
          }}>
            <span>{pageStart.toLocaleString()}-{pageEnd.toLocaleString()} of {totalRows.toLocaleString()}</span>
            <div style={{ display: 'flex', gap: '6px' }}>
              <button type="button" disabled={!canPrev} onClick={() => setOffset(Math.max(0, offset - PAGE_SIZE))} style={pagerStyle(canPrev)}>
                Prev
              </button>
              <button type="button" disabled={!canNext} onClick={() => setOffset(offset + PAGE_SIZE)} style={pagerStyle(canNext)}>
                Next
              </button>
            </div>
          </div>
        </>
      )}
      {exportState && exportState !== 'downloading' ? (
        <div style={{ padding: '0 12px 10px', fontSize: '11px', color: 'var(--danger, #b42318)' }}>{exportState}</div>
      ) : null}
    </div>
  )
}
