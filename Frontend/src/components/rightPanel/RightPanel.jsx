import DiscoveryPanel from './DiscoveryPanel'
import JobsPanel from './JobsPanel'
import PanelControl from './PanelControl'
import { PANEL_HEADER_HEIGHT } from '../../utils/panelLayout'

const TERMINAL_STATUSES = new Set(['ready', 'failed', 'expired', 'cancelled'])

export default function RightPanel({
  tab = null,
  onSelectTab,
  discovery,
  jobs,
  jobsError,
  onCancelJob,
  onRefreshJobs,
  onRetrieve,
  onViewResult,
}) {
  const hasRunningJobs = jobs.some(job => !TERMINAL_STATUSES.has(job.status))
  const isActive = tab !== null

  const activePanel = tab === 'discover' ? (
    <DiscoveryPanel discovery={discovery} onRetrieve={onRetrieve} />
  ) : tab === 'jobs' ? (
    <JobsPanel
      jobs={jobs}
      error={jobsError}
      onCancel={onCancelJob}
      onRefresh={onRefreshJobs}
      onViewResult={onViewResult}
    />
  ) : null

  return (
    <div style={{
      width: '245px',
      flexShrink: 0,
      borderLeft: '1px solid var(--border)',
      background: isActive ? 'var(--bg-card)' : 'var(--bg-primary)',
      display: 'flex',
      flexDirection: 'column',
      overflow: 'hidden',
    }}>
      <div style={{
        height: `${PANEL_HEADER_HEIGHT}px`,
        boxSizing: 'border-box',
        borderBottom: '1px solid var(--border)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '0 22px 0 12px',
        flexShrink: 0,
      }}>
        <PanelControl
          tab={tab}
          onSelectTab={onSelectTab}
          hasRunningJobs={hasRunningJobs}
        />
      </div>

      {activePanel && (
        <div style={{
          flex: 1,
          minHeight: 0,
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          padding: '14px 22px 16px 12px',
        }}>
          {activePanel}
        </div>
      )}
    </div>
  )
}
