import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import remarkMath from 'remark-math'
import rehypeKatex from 'rehype-katex'
import { reachableArtifacts } from '../../utils/artifactReachability'
import { compareBadgeLabel, isChartComparable, isSelectionFull, slotIndexOf } from '../../utils/compareMode'
import { compactDateRange } from '../../utils/displayFormat.js'
import { isGroundMapArtifact } from '../../utils/groundMap.js'
import { cleanStatusMessage } from '../../utils/workflowStage'
import CardPreview from './CardPreview.jsx'
import { ToolStep, ToolStepsCard } from './ToolStepsCard.jsx'
import VariableChoicePicker from './VariableChoicePicker'
import WorkflowStrip from './WorkflowStrip'

const TYPE_LABEL = { map: 'Map', comparison: 'Comparison', timeseries: 'Time series', table: 'Table' }

// Detect fenced vs inline code via className ("language-*") since react-markdown v10 removed `inline`.
const MARKDOWN_COMPONENTS = {
  p: ({ children }) => <p style={{ margin: '0 0 8px' }}>{children}</p>,
  h1: ({ children }) => <p style={{ margin: '0 0 6px', fontWeight: 700, fontSize: '16px' }}>{children}</p>,
  h2: ({ children }) => <p style={{ margin: '0 0 6px', fontWeight: 500, fontSize: '14px' }}>{children}</p>,
  h3: ({ children }) => <p style={{ margin: '0 0 4px', fontWeight: 500 }}>{children}</p>,
  ul: ({ children }) => <ul style={{ margin: '0 0 8px', paddingLeft: '18px' }}>{children}</ul>,
  ol: ({ children }) => <ol style={{ margin: '0 0 8px', paddingLeft: '18px' }}>{children}</ol>,
  li: ({ children }) => <li style={{ marginBottom: '3px' }}>{children}</li>,
  strong: ({ children }) => <strong style={{ fontWeight: 500, color: 'var(--text-primary)' }}>{children}</strong>,
  pre: ({ children }) => (
    <pre style={{
      background: 'var(--bg-secondary)', borderRadius: '8px', padding: '10px 12px', overflowX: 'auto',
      fontSize: '12px', fontFamily: 'var(--font-mono, monospace)', margin: '4px 0 8px', border: '1px solid var(--border)',
    }}>{children}</pre>
  ),
  code: ({ className, children }) => (className ? (
    <code style={{ fontFamily: 'var(--font-mono, monospace)', fontSize: '12px' }}>{children}</code>
  ) : (
    <code style={{
      background: 'var(--bg-secondary)', borderRadius: '4px', padding: '1px 5px',
      fontFamily: 'var(--font-mono, monospace)', fontSize: '12px', color: 'var(--teal-text)',
    }}>{children}</code>
  )),
  a: ({ href, children }) => (
    <a href={href} target="_blank" rel="noreferrer" style={{ color: 'var(--teal-text)', textDecoration: 'underline', textUnderlineOffset: '2px' }}>
      {children}
    </a>
  ),
  table: ({ children }) => (
    <div style={{ overflowX: 'auto', margin: '8px 0' }}>
      <table style={{ borderCollapse: 'collapse', fontSize: '12px', width: '100%' }}>{children}</table>
    </div>
  ),
  th: ({ children }) => (
    <th style={{
      padding: '6px 10px', borderBottom: '1px solid var(--border)', textAlign: 'left',
      fontWeight: 500, color: 'var(--text-secondary)', fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.04em',
    }}>{children}</th>
  ),
  td: ({ children }) => (
    <td style={{ padding: '6px 10px', borderBottom: '1px solid var(--border)' }}>{children}</td>
  ),
}

function outputLabel(item) {
  if (item.kind === 'chart') {
    const chart = item.data
    const p = chart.provenance || {}
    const dateRange = compactDateRange(p.start_date, p.end_date)
    return {
      title: chart.title || p.variable || chart.variable || 'Output',
      subtitle: [p.region_name, dateRange].filter(Boolean).join(' · '),
    }
  }
  const artifact = item.data
  const rowCount = artifact.rows?.length || artifact.row_count
  let subtitle = TYPE_LABEL[artifact.type] || artifact.type
  if (rowCount) {
    subtitle = isGroundMapArtifact(artifact) ? `Map · ${rowCount} monitors` : `Table · ${rowCount} rows`
  }
  return { title: artifact.title || 'Output', subtitle }
}

function AssistantAvatar({ isUser = false }) {
  return (
    <div style={{
      width: '28px', height: '28px', borderRadius: '50%', flexShrink: 0, marginTop: '2px',
      background: isUser ? 'var(--bg-tertiary)' : 'var(--teal-light)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
    }}>
      {isUser ? (
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="var(--text-muted)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>
        </svg>
      ) : (
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="var(--teal)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="10"/><path d="M2 12h4M18 12h4M12 2v4M12 18v4"/>
        </svg>
      )}
    </div>
  )
}

function OutputCard({ item, active, inert, slotBadge, onClick }) {
  const { title, subtitle } = outputLabel(item)
  return (
    <div
      onClick={inert ? undefined : onClick}
      style={{
        display: 'flex', gap: '11px', alignItems: 'center',
        border: `1px solid ${active || slotBadge ? 'var(--teal)' : 'var(--border)'}`,
        borderRadius: '10px', padding: '10px', background: 'var(--bg-card)',
        cursor: inert ? 'not-allowed' : 'pointer', opacity: inert ? 0.45 : 1,
        transition: 'border-color 0.15s, opacity 0.15s',
      }}
    >
      <CardPreview item={item} />
      <div style={{ minWidth: 0, flex: 1 }}>
        <div style={{
          fontSize: '12.5px', fontWeight: 700, color: 'var(--text-primary)',
          overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
        }}>
          {title}
        </div>
        {subtitle && (
          <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '1px' }}>{subtitle}</div>
        )}
        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginTop: '5px' }}>
          <div style={{
            display: 'inline-block', fontSize: '10.5px', fontWeight: 700,
            color: 'var(--teal-text)', background: 'var(--teal-light)',
            borderRadius: '5px', padding: '2px 7px',
          }}>
            ✓ Completed
          </div>
          {slotBadge && (
            <div style={{
              display: 'inline-block', fontSize: '10.5px', fontWeight: 700,
              color: 'var(--teal-text)', background: 'var(--bg-card)',
              border: '1px solid var(--teal)', borderRadius: '5px', padding: '2px 7px',
            }}>
              {slotBadge}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

function FollowupChips({ suggestions, onSend }) {
  if (!suggestions?.length) return null
  return (
    <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', padding: '2px 2px 0' }}>
      {suggestions.map((text, i) => (
        <button
          key={i}
          onClick={() => onSend(text)}
          style={{
            padding: '6px 12px', borderRadius: '100px', fontSize: '12px', fontFamily: 'var(--font)',
            background: 'var(--bg-card)', border: '1px solid var(--border)', color: 'var(--teal-text)', cursor: 'pointer',
            transition: 'border-color 0.15s, background 0.15s',
          }}
          onMouseEnter={e => { e.currentTarget.style.borderColor = 'var(--teal)'; e.currentTarget.style.background = 'var(--teal-light)' }}
          onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.background = 'var(--bg-card)' }}
        >
          {text}
        </button>
      ))}
    </div>
  )
}

function ReloadSessionButton({ onReloadSession }) {
  if (!onReloadSession) return null
  return (
    <button
      type="button"
      onClick={onReloadSession}
      style={{
        marginTop: '8px', padding: '6px 12px', borderRadius: '100px',
        fontSize: '12px', fontWeight: 600, fontFamily: 'var(--font)',
        background: 'var(--bg-card)', border: '1px solid var(--error-border)',
        color: 'var(--error)', cursor: 'pointer',
      }}
    >
      Reload session
    </button>
  )
}

export function LoadingMessage({ toolCalls, statusMessage, workflowStage, startedAt }) {
  const hasWorkflowStrip = workflowStage?.active
  const statusText = cleanStatusMessage(statusMessage)
  const dots = (size, padTop = 0) => (
    <div style={{ display: 'flex', gap: '4px', alignItems: 'center', paddingTop: padTop }}>
      {[0, 1, 2].map(i => (
        <div key={i} style={{
          width: `${size}px`, height: `${size}px`, borderRadius: '50%',
          background: 'var(--text-muted)', animation: `wm-bounce 1.2s ease-in-out ${i * 0.2}s infinite`,
        }} />
      ))}
    </div>
  )

  return (
    <div style={{ display: 'flex', justifyContent: 'flex-start', alignItems: 'flex-start', gap: '10px' }}>
      <AssistantAvatar />
      <div style={{
        maxWidth: '78%', padding: '10px 14px', borderRadius: '14px 14px 14px 4px',
        background: 'var(--bg-card)', border: '1px solid var(--border)',
        fontSize: '13px', lineHeight: '1.6', minWidth: '72px',
      }}>
        {toolCalls?.length > 0 ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
            {toolCalls.map((tc, i) => <ToolStep key={i} tc={tc} />)}
            {hasWorkflowStrip ? (
              <div style={{ marginTop: '5px', paddingLeft: '3px' }}>
                <WorkflowStrip workflowStage={workflowStage} startedAt={startedAt} />
              </div>
            ) : statusText && (
              <div style={{ marginTop: '5px', paddingLeft: '3px', color: 'var(--text-muted)', fontSize: '12px', lineHeight: 1.45 }}>
                {statusText}
              </div>
            )}
            {dots(4, '8px')}
          </div>
        ) : hasWorkflowStrip ? (
          <WorkflowStrip workflowStage={workflowStage} startedAt={startedAt} />
        ) : statusText ? (
          <div style={{ color: 'var(--text-muted)', fontSize: '12px', lineHeight: 1.45 }}>{statusText}</div>
        ) : dots(5)}
      </div>
    </div>
  )
}

export function MessageBubble({
  msg, onFollowupClick, focusedOutput, onFocusOutput,
  compareMode, compareSelection, onToggleCompareSlot, onCompareCapFull,
  onReloadSession, isLatestAssistant,
}) {
  const isUser = msg.role === 'user'
  const comparing = compareMode === 'active'

  const handleCardClick = (kind, data) => {
    if (!comparing) {
      onFocusOutput({ kind, data })
      return
    }
    if (!isChartComparable(data, compareSelection)) return
    const alreadyIn = slotIndexOf(compareSelection, data) !== -1
    if (!alreadyIn && isSelectionFull(compareSelection)) {
      onCompareCapFull()
      return
    }
    onToggleCompareSlot(data)
  }

  return (
    <div style={{ display: 'flex', gap: '10px', flexDirection: isUser ? 'row-reverse' : 'row', alignItems: 'flex-start' }}>
      <AssistantAvatar isUser={isUser} />
      <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', maxWidth: '78%', minWidth: 0 }}>
        {!isUser && msg.toolCalls?.length > 0 && (
          <ToolStepsCard toolCalls={msg.toolCalls} error={msg.isError} />
        )}

        {(msg.content || isUser) && (
          <div
            className="msg-bubble"
            style={{
              padding: '10px 14px',
              borderRadius: isUser ? '14px 14px 4px 14px' : '14px 14px 14px 4px',
              background: isUser ? 'var(--accent)' : msg.isError ? 'var(--error-bg)' : 'var(--bg-card)',
              color: isUser ? 'var(--accent-text)' : msg.isError ? 'var(--error)' : 'var(--text-primary)',
              border: isUser ? 'none' : msg.isError ? '1px solid var(--error-border)' : '1px solid var(--border)',
              fontSize: '13.5px', lineHeight: '1.65', wordBreak: 'break-word', overflow: 'hidden',
            }}
          >
            {isUser ? (
              <span style={{ whiteSpace: 'pre-wrap' }}>{msg.content}</span>
            ) : (
              <>
                {msg.isError && msg.workflowStage?.failedStage && (
                  <WorkflowStrip workflowStage={msg.workflowStage} />
                )}
                {msg.content && (
                  <ReactMarkdown
                    remarkPlugins={[remarkGfm, remarkMath]}
                    rehypePlugins={[rehypeKatex]}
                    components={MARKDOWN_COMPONENTS}
                  >
                    {msg.content}
                  </ReactMarkdown>
                )}
                {msg.isConnectionLost && <ReloadSessionButton onReloadSession={onReloadSession} />}
              </>
            )}
          </div>
        )}

        {!isUser && (msg.charts?.length > 0 || reachableArtifacts(msg).length > 0) && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '7px' }}>
            {msg.charts?.map((chart, i) => (
              <OutputCard
                key={`chart-${i}`}
                item={{ kind: 'chart', data: chart }}
                active={!comparing && focusedOutput?.kind === 'chart' && focusedOutput.data === chart}
                inert={comparing && !isChartComparable(chart, compareSelection)}
                slotBadge={comparing ? compareBadgeLabel(compareSelection, chart) : null}
                onClick={() => handleCardClick('chart', chart)}
              />
            ))}
            {reachableArtifacts(msg).map((artifact, i) => (
              <OutputCard
                key={artifact.id || `artifact-${i}`}
                item={{ kind: 'artifact', data: artifact }}
                active={!comparing && focusedOutput?.kind === 'artifact' && focusedOutput.data === artifact}
                inert={comparing && !isChartComparable(artifact, compareSelection)}
                slotBadge={comparing ? compareBadgeLabel(compareSelection, artifact) : null}
                onClick={() => handleCardClick('artifact', artifact)}
              />
            ))}
          </div>
        )}

        {!isUser && !msg.isLoading && (
          <VariableChoicePicker variableChoice={msg.variableChoice} onSend={onFollowupClick} />
        )}

        {isLatestAssistant && !isUser && !msg.isLoading && (
          <FollowupChips suggestions={msg.suggestedFollowups} onSend={onFollowupClick} />
        )}
      </div>
    </div>
  )
}
