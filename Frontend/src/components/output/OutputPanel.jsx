import { useMemo, useState, useEffect, useRef } from 'react'
import { TimeSeriesPanel, ProfilePanel, ChartToolbar } from './ChartMessage'
import MapLibreHeatmapPanel from './MapLibreHeatmapPanel.jsx'
import MapLibreSmokePanel from './MapLibreSmokePanel.jsx'
import HeatmapMultiPanel from './HeatmapMultiPanel.jsx'
import CompareGrid from './CompareGrid.jsx'
import ArtifactMessage, { TableArtifactMessage } from './ArtifactMessage'
import TableMapPanel from './TableMapPanel.jsx'
import RelatedVariablesPanel from './RelatedVariablesPanel.jsx'
import MapScrubber from './MapScrubber.jsx'
import { CollapseHint, HeaderRightControls } from './OutputHeader.jsx'
import { MetadataTab, StatisticsTab } from './OutputMetadataTabs.jsx'
import { useFrameStack } from '../../hooks/useFrameStack.js'
import { resolveFrameState } from '../../utils/frameAxis.js'
import { resolveScrubberScale } from '../../utils/frameScale.js'
import { resolveFrameDelta } from '../../utils/frameDelta.js'
import { statsForStop } from '../../utils/frameStats.js'
import {
  extentOverstatementNote, resolveScrubStop, resolveStatisticChoice, resolveStatisticSource,
} from '../../utils/frameStatistic.js'
import { selectFrame } from '../../utils/frameStack.js'
import { PANEL_MIN_WIDTH, PANEL_HEADER_HEIGHT } from '../../utils/panelLayout.js'
import { compactDateRange, formatUnits } from '../../utils/displayFormat.js'
import SciText from '../shared/SciText.jsx'
import { filledCharts } from '../../utils/compareMode'
import { focusChartPayload } from '../../utils/compareSlotOverview'
import { shouldShowCollapseHint } from '../../utils/compareLayoutHint'
import { isGroundMapArtifact } from '../../utils/groundMap.js'

const panelRootStyle = {
  flex: 1,
  minWidth: `${PANEL_MIN_WIDTH}px`,
  display: 'flex',
  flexDirection: 'column',
  background: 'var(--bg-primary)',
}
const panelRootClipped = { ...panelRootStyle, overflow: 'hidden' }

const panelHeaderStyle = {
  height: `${PANEL_HEADER_HEIGHT}px`,
  padding: '0 22px',
  borderBottom: '1px solid var(--border)',
  display: 'flex',
  alignItems: 'center',
  gap: '24px',
  flexShrink: 0,
  boxSizing: 'border-box',
}

const panelTitleStyle = {
  fontSize: '16px',
  fontWeight: 800,
  color: 'var(--text-primary)',
  minWidth: 0,
  display: '-webkit-box',
  WebkitLineClamp: 2,
  WebkitBoxOrient: 'vertical',
  overflow: 'hidden',
  lineHeight: 1.25,
}

const SINGLE_MAP_MAX_HEIGHT = 560
const SINGLE_MAP_MIN_HEIGHT = 320

function FittedSingleMap(props) {
  const ref = useRef(null)
  const [height, setHeight] = useState(null)
  useEffect(() => {
    const wrapper = ref.current
    const pane = wrapper?.parentElement
    if (!pane) return undefined
    const measure = () => {
      const style = getComputedStyle(pane)
      const visible = pane.clientHeight - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom)
      setHeight((prev) => {
        const extra = prev === null ? 0 : wrapper.offsetHeight - prev
        return Math.floor(Math.min(SINGLE_MAP_MAX_HEIGHT, Math.max(SINGLE_MAP_MIN_HEIGHT, visible - extra)))
      })
    }
    const observer = new ResizeObserver(measure)
    observer.observe(pane)
    observer.observe(wrapper)
    return () => observer.disconnect()
  }, [])
  return (
    <div ref={ref} style={{ flexShrink: 0 }}>
      {height !== null && <MapLibreHeatmapPanel {...props} height={height} />}
    </div>
  )
}

function chartTitle(chart) {
  return chart.title || chart.provenance?.variable || chart.variable || 'Output'
}

function chartMetaChips(chart) {
  const p = chart.provenance || {}
  const chips = []
  if (p.dataset) chips.push(p.dataset)
  const units = chart.units || p.units
  if (units) chips.push(formatUnits(units))
  const dateRange = compactDateRange(p.start_date, p.end_date, ' → ')
  if (dateRange) chips.push(dateRange)
  if (p.region_name) chips.push(p.region_name)
  return chips
}

function artifactMetaChips(artifact) {
  const meta = artifact?.metadata || {}
  const chips = []
  const firstRow = Array.isArray(artifact?.rows) ? artifact.rows[0] : null
  const variable = meta.variable || firstRow?.pollutant_standard || meta.endpoint
  const units = meta.units || firstRow?.units
  const date = firstRow?.date || firstRow?.period
  if (variable) chips.push(variable)
  if (units) chips.push(formatUnits(units))
  if (date) chips.push(date)
  if (Array.isArray(meta.bbox)) chips.push(meta.bbox.map(v => Number(v).toFixed(2)).join(', '))
  if (Array.isArray(artifact?.rows) && artifact.rows.length) {
    chips.push(`${artifact.rows.length} stations`)
  }
  return chips
}

function TabButton({ label, active, onClick }) {
  return (
    <div
      onClick={onClick}
      style={{
        fontSize: '13px', fontWeight: 700,
        color: active ? 'var(--text-primary)' : 'var(--text-muted)',
        padding: '8px 14px 12px', cursor: 'pointer',
        borderBottom: `2px solid ${active ? 'var(--teal)' : 'transparent'}`,
      }}
    >
      {label}
    </div>
  )
}

function MetaChip({ children }) {
  return (
    <div style={{
      fontSize: '11.5px', fontWeight: 600, color: 'var(--text-secondary)',
      background: 'var(--bg-secondary)', border: '1px solid var(--border)',
      borderRadius: '7px', padding: '5px 10px',
    }}>
      <SciText>{children}</SciText>
    </div>
  )
}

const CHART_TABS = {
  smoke_map: ['map'],
  heatmap: ['map', 'statistics', 'metadata'],
  heatmap_multi: ['map', 'metadata'],
  timeseries: ['chart', 'statistics', 'metadata'],
  profile: ['chart', 'metadata'],
}
const ARTIFACT_TABS = {
  ground_map: ['map', 'table', 'metadata'],
  table: ['table', 'metadata'],
  timeseries: ['metadata'],
}
const TAB_LABELS = { map: 'Map', chart: 'Chart', statistics: 'Statistics', metadata: 'Metadata', table: 'Table' }

function ArtifactTabsPanel({
  artifact,
  compareControlProps,
  rightPanelTab,
  onSelectRightPanelTab,
  hasRunningJobs,
}) {
  const tabs = ARTIFACT_TABS[isGroundMapArtifact(artifact) ? 'ground_map' : artifact.type] || ['metadata']
  const [activeTab, setActiveTab] = useState(tabs[0])
  const metaChips = useMemo(() => artifactMetaChips(artifact), [artifact])

  return (
    <div style={panelRootClipped}>
      <div style={{ ...panelHeaderStyle, justifyContent: 'space-between' }}>
        <div title={artifact.title || 'Output'} style={panelTitleStyle}>{artifact.title || 'Output'}</div>
        <HeaderRightControls
          compareControlProps={compareControlProps}
          rightPanelTab={rightPanelTab}
          onSelectRightPanelTab={onSelectRightPanelTab}
          hasRunningJobs={hasRunningJobs}
        />
      </div>

      {metaChips.length > 0 && (
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', padding: '12px 22px 0' }}>
          {metaChips.map((chip, i) => <MetaChip key={i}>{chip}</MetaChip>)}
        </div>
      )}

      <div style={{ display: 'flex', gap: '4px', padding: '14px 22px 0', borderBottom: '1px solid var(--border)', flexShrink: 0 }}>
        {tabs.map(tab => (
          <TabButton key={tab} label={TAB_LABELS[tab]} active={activeTab === tab} onClick={() => setActiveTab(tab)} />
        ))}
      </div>

      <div style={{
        flex: 1, minHeight: 0, overflow: 'auto', padding: '18px 22px',
        display: 'flex', flexDirection: 'column', gap: '14px',
      }}>
        {activeTab === 'map' && <TableMapPanel artifact={artifact} />}
        {activeTab === 'table' && <TableArtifactMessage artifact={artifact} />}
        {activeTab === 'metadata' && <MetadataTab artifact={artifact} />}
      </div>
    </div>
  )
}

export default function OutputPanel({
  focusedOutput, onFocusOutput, onSend,
  compareMode = 'off', compareCount = 2, compareSelection = [], compareSessionId = 0,
  onStartCompare, onCancelChooseCompare, onEnterCompare, onExitCompare,
  sessionsCollapsed = false, chatCollapsed = false, rightPanelCollapsed = false,
  onCollapseSessions, onCollapseRightPanel,
  rightPanelTab = null, onSelectRightPanelTab, hasRunningJobs = false,
}) {
  const kind = focusedOutput?.kind
  const chart = kind === 'chart' ? focusedOutput.data : null
  const artifact = kind === 'artifact' ? focusedOutput.data : null
  const isMetadataTabbedArtifact = artifact?.type === 'table' || artifact?.type === 'timeseries'

  const availableTabs = chart ? (CHART_TABS[chart.type] || ['metadata']) : []
  const tabsSignature = availableTabs.join(',')
  const [tabChoice, setTabChoice] = useState({ source: focusedOutput, signature: tabsSignature, tab: availableTabs[0] })
  const tabChoiceIsStale = tabChoice.source !== focusedOutput || tabChoice.signature !== tabsSignature
  const activeTab = tabChoiceIsStale ? availableTabs[0] : tabChoice.tab
  const setActiveTab = tab => setTabChoice({ source: focusedOutput, signature: tabsSignature, tab })
  const [autoScaleEach, setAutoScaleEach] = useState(true)
  const [hintDismissedForSession, setHintDismissedForSession] = useState(null)
  const plotRootRef = useRef(null)

  const [scrubChoice, setScrubChoice] = useState({ source: null, on: false, index: 0, statistic: 'mean' })
  const scrubStale = scrubChoice.source !== focusedOutput
  const scrubbing = !scrubStale && scrubChoice.on
  const askedStatistic = scrubStale ? 'mean' : scrubChoice.statistic
  const frameSource = useMemo(
    () => resolveStatisticSource(chart, askedStatistic),
    [chart, askedStatistic],
  )
  const frameLoad = useFrameStack(frameSource, scrubbing)
  const statistic = useMemo(
    () => resolveStatisticChoice(chart, askedStatistic, frameLoad.loadState),
    [chart, askedStatistic, frameLoad.loadState],
  )
  const frameState = useMemo(
    () => resolveFrameState(chart, frameLoad.loadState, statistic.selected),
    [chart, frameLoad.loadState, statistic.selected],
  )
  const scrubStops = frameState?.axis?.stops || null
  const currentStop = scrubbing
    ? resolveScrubStop({
      stops: scrubStops,
      index: scrubChoice.index,
      sliderEnabled: Boolean(frameState?.sliderEnabled) && !scrubStale,
    })
    : null
  const scrubScale = useMemo(
    () => resolveScrubberScale(chart, scrubbing, statistic.rendered),
    [chart, scrubbing, statistic.rendered],
  )
  const frameDelta = useMemo(
    () => resolveFrameDelta(chart, statistic.rendered),
    [chart, statistic.rendered],
  )
  const stopStats = useMemo(
    () => statsForStop(chart, currentStop, statistic.rendered),
    [chart, currentStop, statistic.rendered],
  )
  const overstatement = useMemo(
    () => extentOverstatementNote(chart, statistic.rendered),
    [chart, statistic.rendered],
  )
  const activeFrame = useMemo(
    () => (scrubbing ? selectFrame(chart, frameLoad.stack, currentStop) : null),
    [scrubbing, chart, frameLoad.stack, currentStop],
  )
  const toggleScrub = () => setScrubChoice({ source: focusedOutput, on: !scrubbing, index: 0, statistic: 'mean' })
  const selectStop = (index) => setScrubChoice({ ...scrubChoice, source: focusedOutput, on: true, index })
  const selectStatistic = (name) => setScrubChoice({ ...scrubChoice, source: focusedOutput, on: true, statistic: name })

  const showCollapseHint = shouldShowCollapseHint({
    compareMode, sessionsCollapsed, chatCollapsed, rightPanelCollapsed,
  }) && hintDismissedForSession !== compareSessionId

  const compareControlProps = {
    compareMode, compareCount, filledCount: filledCharts(compareSelection).length,
    onStart: onStartCompare, onCancelChoosing: onCancelChooseCompare,
    onPickCount: onEnterCompare, onExit: onExitCompare,
  }
  const headerRightProps = {
    compareControlProps, rightPanelTab, onSelectRightPanelTab, hasRunningJobs,
  }

  if (compareMode === 'active') {
    return (
      <div style={panelRootClipped}>
        <div style={{ ...panelHeaderStyle, justifyContent: 'space-between' }}>
          <div style={{ fontSize: '16px', fontWeight: 800, color: 'var(--text-primary)' }}>Compare</div>
          <HeaderRightControls {...headerRightProps} />
        </div>
        {showCollapseHint && (
          <CollapseHint
            onCollapseSessions={onCollapseSessions}
            onCollapseRightPanel={onCollapseRightPanel}
            onDismiss={() => setHintDismissedForSession(compareSessionId)}
          />
        )}
        <div style={{ flex: 1, minHeight: 0, overflow: 'auto', padding: '18px 22px', display: 'flex' }}>
          <CompareGrid
            compareCount={compareCount}
            compareSelection={compareSelection}
            autoScaleEach={autoScaleEach}
            onToggleAutoScale={setAutoScaleEach}
            onFocusChart={onFocusOutput ? (c) => {
              onFocusOutput(focusChartPayload(c))
              onExitCompare?.()
            } : undefined}
          />
        </div>
      </div>
    )
  }

  if (!focusedOutput) {
    return (
      <div style={panelRootStyle}>
        <div style={{ ...panelHeaderStyle, justifyContent: 'flex-end' }}>
          <HeaderRightControls {...headerRightProps} />
        </div>
        <div style={{
          flex: 1, display: 'flex', flexDirection: 'column',
          alignItems: 'center', justifyContent: 'center', textAlign: 'center',
          color: 'var(--text-muted)', padding: '0 24px',
        }}>
          <div style={{ fontSize: '15px', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '6px' }}>
            Ask a question to get started
          </div>
          <div style={{ fontSize: '13px', lineHeight: 1.5, maxWidth: '360px' }}>
            Run an analysis in the chat, then click any output card to open it here — map, chart, statistics, and metadata all in one place.
          </div>
        </div>
      </div>
    )
  }

  if (isMetadataTabbedArtifact) {
    return <ArtifactTabsPanel key={artifact.id} artifact={artifact} {...headerRightProps} />
  }

  if (artifact && !chart) {
    return (
      <div style={panelRootClipped}>
        <div style={{ ...panelHeaderStyle, justifyContent: 'flex-end' }}>
          <HeaderRightControls {...headerRightProps} />
        </div>
        <div style={{ flex: 1, minHeight: 0, overflow: 'auto', padding: '18px 22px' }}>
          <div style={{ fontSize: '16px', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '4px' }}>{artifact.title || 'Output'}</div>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', margin: '10px 0 16px' }}>
            {artifactMetaChips(artifact).map((chip, i) => <MetaChip key={i}>{chip}</MetaChip>)}
          </div>
          <ArtifactMessage artifact={artifact} />
        </div>
      </div>
    )
  }

  const title = chartTitle(chart)
  const metaChips = chartMetaChips(chart)

  return (
    <div style={panelRootClipped}>
      <div style={{ ...panelHeaderStyle, justifyContent: 'space-between' }}>
        <div title={title} style={panelTitleStyle}>{title}</div>
        <HeaderRightControls {...headerRightProps} />
      </div>

      {metaChips.length > 0 && (
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', padding: '12px 22px 0' }}>
          {metaChips.map((chip, i) => <MetaChip key={i}>{chip}</MetaChip>)}
        </div>
      )}

      <div style={{ display: 'flex', gap: '4px', padding: '14px 22px 0', borderBottom: '1px solid var(--border)', flexShrink: 0 }}>
        {availableTabs.map(tab => (
          <TabButton key={tab} label={TAB_LABELS[tab]} active={activeTab === tab} onClick={() => setActiveTab(tab)} />
        ))}
      </div>

      <div
        ref={plotRootRef}
        style={{
          flex: 1, minHeight: 0, overflow: 'auto', padding: '18px 22px',
          display: 'flex', flexDirection: 'column', gap: '14px',
        }}
      >
        {activeTab === 'map' && chart.type === 'heatmap' && (
          <>
            <FittedSingleMap payload={chart} colorScaleOverride={scrubScale} frame={activeFrame} />
            <MapScrubber
              state={frameState}
              delta={frameDelta}
              stop={currentStop}
              stats={stopStats}
              scrubbing={scrubbing}
              onToggle={toggleScrub}
              onSelect={selectStop}
              choice={statistic}
              overstatement={overstatement}
              onSelectStatistic={selectStatistic}
            />
          </>
        )}
        {activeTab === 'map' && chart.type === 'smoke_map' && <MapLibreSmokePanel payload={chart} />}
        {activeTab === 'map' && chart.type === 'heatmap_multi' && <HeatmapMultiPanel payload={chart} />}
        {activeTab === 'chart' && chart.type === 'timeseries' && <TimeSeriesPanel payload={chart} />}
        {activeTab === 'chart' && chart.type === 'profile' && <ProfilePanel payload={chart} />}
        {chart.type !== 'smoke_map' && (activeTab === 'map' || activeTab === 'chart') && (
          <RelatedVariablesPanel chart={chart} onSend={onSend} />
        )}
        {activeTab === 'statistics' && <StatisticsTab chart={chart} stop={currentStop} statistic={statistic.rendered} />}
        {activeTab === 'metadata' && (
          <MetadataTab
            chart={chart}
            onViewStatistics={availableTabs.includes('statistics') ? () => setActiveTab('statistics') : undefined}
          />
        )}
      </div>

      {chart.type !== 'smoke_map' && (activeTab === 'map' || activeTab === 'chart') && (
        <div style={{ padding: '0 22px 14px', flexShrink: 0 }}>
          <ChartToolbar chart={chart} plotRootRef={plotRootRef} />
        </div>
      )}
    </div>
  )
}
