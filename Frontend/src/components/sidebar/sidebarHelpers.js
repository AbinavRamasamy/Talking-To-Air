import { useCallback, useEffect, useRef, useState } from 'react'
import { apiFetch } from '../../utils/apiFetch.js'
import { API_BASE } from '../../config.js'
import { downloadBlob, filenameFromDisposition } from '../../utils/download.js'
import { compareBadgeLabel, isChartComparable, isSelectionFull, slotIndexOf } from '../../utils/compareMode.js'

// Ordered top-to-bottom by where each helper appears in the collapsed and expanded sidebar.

// 1. Dividers & Navigation (top chrome -> nav bar)
export const separatorStyle = {
  width: '32px', height: '1px', background: 'var(--border)',
  margin: '8px auto', flexShrink: 0,
}

export const NAV_ITEMS = [
  { id: 'chats', label: 'Chats', icon: 'chats' },
  { id: 'files', label: 'Files', icon: 'files' },
  { id: 'connectors', label: 'Connectors', icon: 'connectors' },
]

// 2. Section Headings, Shared Text/Card Styles & Hover Tooltips
export const sectionHeadingStyle = {
  fontSize: '10.5px', fontWeight: 700, letterSpacing: '0.06em',
  color: 'var(--text-muted)', textTransform: 'uppercase', padding: '0 10px 8px',
}

export const ellipsisStyle = { overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }

export const cardSurfaceStyle = {
  background: 'var(--bg-card)', border: '1px solid var(--border)',
  borderRadius: '10px', boxShadow: 'var(--shadow-md)',
}

export function useHoverTooltip() {
  const [hoveredItemId, setHoveredItemId] = useState(null)
  const leaveTimerRef = useRef(null)

  useEffect(() => () => {
    if (leaveTimerRef.current) clearTimeout(leaveTimerRef.current)
  }, [])

  const onHover = useCallback((id) => {
    if (leaveTimerRef.current) {
      clearTimeout(leaveTimerRef.current)
      leaveTimerRef.current = null
    }
    setHoveredItemId(id)
  }, [])

  const onLeave = useCallback(() => {
    if (leaveTimerRef.current) clearTimeout(leaveTimerRef.current)
    leaveTimerRef.current = setTimeout(() => setHoveredItemId(null), 180)
  }, [])

  return { hoveredItemId, onHover, onLeave }
}

// 3. Recent Analyses (Chats list & collapsed dots)
export const STATUS_LABEL = { running: 'Still working', done: 'Finished', error: "Didn't finish" }

export function sessionDotStyle(isActive) {
  return {
    width: '6px', height: '6px', borderRadius: '50%', flexShrink: 0,
    background: isActive ? 'var(--teal)' : 'var(--border-hover)',
  }
}

export function normalizeSession(session, index, threadId, turnStatus = {}) {
  const id = typeof session === 'string' ? session : session?.id
  const title = (session && typeof session === 'object' && session.title) || `Session ${index + 1}`
  const isActive = id === threadId
  return { id, title, isActive, status: isActive ? undefined : turnStatus[id] }
}

// 4. Exported Files (File rows, collapsed tiles, compare & CSV download)
export const TYPE_TAG = { table: 'CSV', map: 'MAP', comparison: 'CMP', timeseries: 'TS', heatmap: 'MAP' }

export const tagBadgeStyle = {
  fontSize: '8.5px', fontWeight: 800, letterSpacing: '0.02em',
  background: 'var(--teal-light)', color: 'var(--teal-text)', flexShrink: 0,
}

function artifactMeta(artifact) {
  return {
    tag: TYPE_TAG[artifact?.type] || 'OUT',
    title: artifact?.title || 'Untitled output',
    subtitle: artifact?.type || 'Output',
  }
}

function resolveArtifactInteraction({ artifact, focusedOutput, compareMode, compareSelection }) {
  const targetItem = artifact?.chart || artifact
  const isChart = Boolean(artifact?.chart)
  const comparing = compareMode === 'active'
  const comparable = comparing && targetItem ? isChartComparable(targetItem, compareSelection) : true
  const inSlot = comparing && targetItem ? slotIndexOf(compareSelection, targetItem) !== -1 : false
  const slotBadge = comparing && targetItem ? compareBadgeLabel(compareSelection, targetItem) : null
  const isFocused = !comparing && (
    (isChart && focusedOutput?.kind === 'chart' && (
      focusedOutput.data === targetItem ||
      (focusedOutput.data?.id && focusedOutput.data.id === artifact?.id) ||
      (focusedOutput.data?.chart_id && focusedOutput.data.chart_id === artifact?.id)
    )) ||
    (!isChart && focusedOutput?.kind === 'artifact' && (
      focusedOutput.data === targetItem ||
      (focusedOutput.data?.id && focusedOutput.data.id === artifact?.id)
    ))
  )
  return {
    targetItem, isChart, comparing, comparable, inSlot, slotBadge, isFocused,
    highlighted: isFocused || inSlot,
    blocked: comparing && !comparable,
  }
}

async function downloadArtifact(artifact) {
  const url = artifact.type === 'table'
    ? `${API_BASE}/artifacts/${artifact.id}/csv`
    : `${API_BASE}/chart/${artifact.id}/export.csv`
  const res = await apiFetch(url)
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  const blob = await res.blob()
  downloadBlob(filenameFromDisposition(res.headers.get('content-disposition'), `${artifact.title || artifact.id}.csv`), blob)
}

function useArtifactDownload(artifact) {
  const [downloadState, setDownloadState] = useState('')
  const triggerDownload = useCallback(async (e) => {
    e?.stopPropagation?.()
    if (downloadState === 'downloading') return
    setDownloadState('downloading')
    try {
      await downloadArtifact(artifact)
      setDownloadState('')
    } catch (err) {
      setDownloadState(err.message || 'Failed')
      window.setTimeout(() => setDownloadState(''), 2000)
    }
  }, [artifact, downloadState])
  return [downloadState, triggerDownload]
}

export function useArtifactItem({
  artifact,
  focusedOutput,
  compareMode,
  compareSelection,
  onFocusOutput,
  onToggleCompareSlot,
}) {
  const [downloadState, handleDownload] = useArtifactDownload(artifact)
  const state = resolveArtifactInteraction({ artifact, focusedOutput, compareMode, compareSelection })
  const handleActivate = (e) => {
    e?.stopPropagation?.()
    const { targetItem, isChart, comparing, comparable, inSlot } = state
    if (!targetItem) return
    if (comparing) {
      if (!comparable || (!inSlot && isSelectionFull(compareSelection))) return
      onToggleCompareSlot?.(targetItem)
      return
    }
    onFocusOutput?.({ kind: isChart ? 'chart' : 'artifact', data: targetItem })
  }
  return { state, downloadState, handleDownload, handleActivate, ...artifactMeta(artifact) }
}
