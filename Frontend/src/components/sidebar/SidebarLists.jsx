import { memo, useState } from 'react'
import { useConnectors } from '../../hooks/useConnectors'
import { buildCredentialRequest, connectorBadge, credentialFields, isConnectorLinked } from '../../utils/connectorCard'
import { DownloadIcon, TurnStatusDot } from './SidebarChrome.jsx'
import {
  ellipsisStyle,
  normalizeSession,
  sectionHeadingStyle,
  sessionDotStyle,
  tagBadgeStyle,
  useArtifactItem,
} from './sidebarHelpers.js'

const emptyNoteStyle = { padding: '12px 10px', color: 'var(--text-muted)', fontSize: '12px', fontStyle: 'italic' }

// 1. Chats
const SessionRow = memo(function SessionRow({ id, title, isActive, status, onSwitch, onDelete }) {
  return (
    <div
      className={`session-row${isActive ? ' is-active' : ''}`}
      onClick={() => onSwitch(id)}
      style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px',
        padding: '9px 10px', borderRadius: '8px', cursor: 'pointer',
        background: isActive ? 'var(--teal-light)' : 'transparent',
        borderLeft: `2px solid ${isActive ? 'var(--teal)' : 'transparent'}`,
        transition: 'background 0.15s',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', overflow: 'hidden' }}>
        <span style={sessionDotStyle(isActive)} />
        <span style={{ fontSize: '12.5px', fontWeight: isActive ? 700 : 500, color: 'var(--text-primary)', ...ellipsisStyle }}>
          {title}
        </span>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexShrink: 0 }}>
        {!isActive && <TurnStatusDot status={status} />}
        <button
          onClick={e => onDelete(e, id)}
          className="session-delete-btn"
          title="Delete session"
          style={{
            background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer',
            fontSize: '13px', padding: '2px 4px', borderRadius: '4px', flexShrink: 0, lineHeight: 1,
            opacity: 0, transition: 'opacity 0.15s, color 0.15s',
          }}
        >
          ✕
        </button>
      </div>
    </div>
  )
})

export const ChatsList = memo(function ChatsList({
  sessions,
  threadId,
  turnStatus,
  hasMoreSessions,
  onLoadMoreSessions,
  onSwitch,
  onDelete,
}) {
  return (
    <>
      <div style={sectionHeadingStyle}>Recent analyses</div>
      <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '2px' }}>
        {sessions.length === 0 && (
          <div style={{ ...emptyNoteStyle, color: 'var(--text-hint, var(--text-muted))' }}>No sessions yet</div>
        )}
        {sessions.map((session, i) => {
          const item = normalizeSession(session, i, threadId, turnStatus)
          return <SessionRow key={item.id} {...item} onSwitch={onSwitch} onDelete={onDelete} />
        })}
        {hasMoreSessions && (
          <button
            type="button"
            onClick={onLoadMoreSessions}
            style={{
              background: 'transparent', border: 'none', cursor: 'pointer', textAlign: 'left',
              padding: '9px 10px', borderRadius: '8px', fontSize: '12px', fontWeight: 600, color: 'var(--text-muted)',
            }}
          >
            Load older analyses
          </button>
        )}
      </div>
    </>
  )
})

// 2. Files
const FileRow = memo(function FileRow(props) {
  const { state, downloadState, handleDownload, handleActivate, tag, title } = useArtifactItem(props)
  const { artifact } = props

  return (
    <div
      onClick={handleActivate}
      style={{
        display: 'flex', alignItems: 'center', gap: '9px', padding: '9px 10px', borderRadius: '8px',
        background: state.highlighted ? 'var(--teal-light)' : 'var(--bg-card)',
        border: `1px solid ${state.highlighted ? 'var(--teal)' : 'var(--border)'}`,
        cursor: state.blocked ? 'not-allowed' : 'pointer',
        opacity: state.blocked ? 0.45 : 1,
        transition: 'background 0.15s, border-color 0.15s, opacity 0.15s',
      }}
    >
      <div style={{
        ...tagBadgeStyle, width: '26px', height: '26px', borderRadius: '6px',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>
        {tag}
      </div>
      <div style={{ minWidth: 0, flex: 1 }}>
        <div style={{ fontSize: '12px', fontWeight: 700, ...ellipsisStyle }}>{title}</div>
        <div style={{ fontSize: '10.5px', color: downloadState && downloadState !== 'downloading' ? 'var(--error)' : 'var(--text-muted)', marginTop: '1px' }}>
          {downloadState === 'downloading' ? 'Downloading…' : (state.slotBadge || downloadState || artifact.type)}
        </div>
      </div>
      <span onClick={handleDownload} title="Download CSV" style={{ color: 'var(--text-muted)', cursor: 'pointer', display: 'flex', flexShrink: 0 }}>
        <DownloadIcon size={13} />
      </span>
    </div>
  )
})

export const FilesList = memo(function FilesList({
  artifacts,
  focusedOutput,
  onFocusOutput,
  compareMode,
  compareSelection,
  onToggleCompareSlot,
}) {
  return (
    <>
      <div style={sectionHeadingStyle}>Exported files</div>
      <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '6px' }}>
        {artifacts.length === 0 && <div style={emptyNoteStyle}>No outputs yet</div>}
        {artifacts.map((artifact, i) => (
          <FileRow
            key={artifact.id || i}
            artifact={artifact}
            focusedOutput={focusedOutput}
            onFocusOutput={onFocusOutput}
            compareMode={compareMode}
            compareSelection={compareSelection}
            onToggleCompareSlot={onToggleCompareSlot}
          />
        ))}
      </div>
    </>
  )
})

// 3. Connections
const CONNECTOR_ICONS = { earthdata: '🛰️', epa_aqs: '📡' }

const CONNECTION_BADGE = { connected: 'Connected', expired: 'Expired', error: 'Error' }

function ConnectorCard({ connector, onSave, onDisconnect }) {
  const [expanded, setExpanded] = useState(false)
  const [values, setValues] = useState({})
  const [busy, setBusy] = useState(false)
  const [cardError, setCardError] = useState(null)

  const badge = connectorBadge(connector)
  const linked = isConnectorLinked(connector)
  const fields = credentialFields(connector)
  const ready = buildCredentialRequest(connector, values) !== null
  const isConnected = connector?.status === 'connected'
  const shortLabel = CONNECTION_BADGE[connector?.status] || 'Connect'

  const handleSave = async (event) => {
    event.preventDefault()
    if (!ready) return
    setBusy(true)
    setCardError(null)
    try {
      await onSave(connector, values)
      setValues({})
      setExpanded(false)
    } catch (err) {
      setCardError(err.message || 'Failed to save')
    } finally {
      setBusy(false)
    }
  }

  const handleDisconnect = async () => {
    if (!window.confirm(`Disconnect ${connector.display_name}?`)) return
    setBusy(true)
    setCardError(null)
    try {
      await onDisconnect(connector.connector_type)
    } catch (err) {
      setCardError(err.message || 'Failed to disconnect')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div style={{ borderRadius: '8px', background: 'var(--bg-card)', border: '1px solid var(--border)', overflow: 'hidden' }}>
      <button
        type="button"
        onClick={() => setExpanded(v => !v)}
        style={{
          width: '100%', display: 'flex', flexDirection: 'column', gap: '4px',
          padding: '12px', background: 'transparent', border: 0, cursor: 'pointer', textAlign: 'left',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <div style={{
            flexShrink: 0, width: '24px', height: '24px', borderRadius: '6px',
            background: 'var(--bg-primary)', border: '1px solid var(--border)',
            display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '12px',
          }}>
            {CONNECTOR_ICONS[connector.connector_type] || '🔗'}
          </div>
          <div style={{ flex: 1, minWidth: 0, fontSize: '13px', fontWeight: 700, ...ellipsisStyle }}>
            {connector.display_name}
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
          <div style={{ flex: 1, minWidth: 0, fontSize: '11px', fontWeight: 600, color: badge.color }}>
            {badge.label}
          </div>
          <span style={{
            flexShrink: 0, fontSize: '10.5px', fontWeight: 700, padding: '4px 10px', borderRadius: '999px',
            whiteSpace: 'nowrap', transition: 'background 0.15s, color 0.15s, border-color 0.15s',
            background: isConnected ? 'var(--teal)' : 'transparent',
            color: isConnected ? 'white' : badge.color,
            border: isConnected ? '1px solid var(--teal)' : '1px solid var(--border)',
          }}>
            {shortLabel}
          </span>
        </div>
      </button>

      {expanded && (
        <div style={{
          padding: '10px 12px 12px', display: 'flex', flexDirection: 'column', gap: '8px',
          borderTop: '1px solid var(--border)',
        }}>
          <div style={{ fontSize: '11.5px', color: 'var(--text-muted)', lineHeight: 1.4 }}>{connector.description}</div>

          <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: fields.length > 1 ? 'column' : 'row', gap: '6px' }}>
            {fields.map((field, index) => (
              <input
                key={field.name}
                type={field.type}
                aria-label={field.placeholder}
                value={values[field.name] || ''}
                onChange={e => setValues(prev => ({ ...prev, [field.name]: e.target.value }))}
                placeholder={linked && field.name === 'token' ? 'Paste a new token to replace it' : field.placeholder}
                autoComplete={field.autoComplete}
                autoFocus={index === 0}
                style={{
                  flex: 1, minWidth: 0, minHeight: '30px', border: '1px solid var(--border)', borderRadius: '6px',
                  background: 'var(--bg-primary)', color: 'var(--text-primary)', padding: '0 8px', fontSize: '12px',
                }}
              />
            ))}
            <button
              type="submit"
              disabled={busy || !ready}
              style={{
                flexShrink: 0, height: '30px', padding: '0 10px', border: 0, borderRadius: '6px',
                background: 'var(--teal)', color: 'white', fontSize: '12px', fontWeight: 600,
                cursor: busy ? 'not-allowed' : 'pointer', opacity: busy ? 0.75 : 1,
              }}
            >
              {busy ? 'Saving…' : 'Save'}
            </button>
          </form>

          {cardError && <div style={{ fontSize: '11px', color: 'var(--error)' }}>{cardError}</div>}

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
            <a href={connector.token_docs_url} target="_blank" rel="noreferrer" style={{ fontSize: '11px', color: 'var(--teal-text)' }}>
              {connector.docs_link_label || 'How to get one'}
            </a>
            {linked && (
              <button
                type="button"
                onClick={handleDisconnect}
                disabled={busy}
                style={{
                  background: 'transparent', border: 'none', color: 'var(--text-muted)',
                  cursor: busy ? 'not-allowed' : 'pointer', fontSize: '11px', padding: 0,
                }}
              >
                Disconnect
              </button>
            )}
          </div>

          <div style={{ fontSize: '10.5px', color: 'var(--text-hint, var(--text-muted))', fontStyle: 'italic' }}>
            Stored encrypted. Never shown again, to anyone, after save.
          </div>
        </div>
      )}
    </div>
  )
}

export function ConnectionsList() {
  const { connectors, loading, error, notConfigured, saveCredentials, disconnect } = useConnectors()

  return (
    <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column' }}>
      <div style={sectionHeadingStyle}>Connected services</div>
      {notConfigured ? (
        <div style={emptyNoteStyle}>
          Connectors aren't configured on this deployment. That's a server-side choice, not a bug.
        </div>
      ) : (
        <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {loading && connectors.length === 0 && (
            <div style={{ padding: '12px 10px', fontSize: '12px', color: 'var(--text-muted)' }}>Loading…</div>
          )}
          {error && <div style={{ padding: '0 10px', fontSize: '12px', color: 'var(--error)' }}>{error}</div>}
          {!loading && connectors.length === 0 && !error && <div style={emptyNoteStyle}>No connectors available</div>}
          {connectors.map(connector => (
            <ConnectorCard
              key={connector.connector_type}
              connector={connector}
              onSave={saveCredentials}
              onDisconnect={disconnect}
            />
          ))}
        </div>
      )}
    </div>
  )
}
