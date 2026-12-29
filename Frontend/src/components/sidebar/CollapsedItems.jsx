import { memo, useRef, useState } from 'react'
import { DownloadIcon, TurnStatusDot } from './SidebarChrome.jsx'
import {
  STATUS_LABEL,
  cardSurfaceStyle,
  ellipsisStyle,
  normalizeSession,
  sessionDotStyle,
  tagBadgeStyle,
  useArtifactItem,
  useHoverTooltip,
} from './sidebarHelpers.js'

function CollapsedTooltipItem({
  hoverId,
  title,
  ariaLabel,
  onClick,
  isHovered,
  onHover,
  onLeave,
  buttonStyle,
  tooltipStyle,
  onTooltipClick,
  tooltipContent,
  children,
}) {
  const [coords, setCoords] = useState({ top: 0 })
  const itemRef = useRef(null)

  const handleMouseEnter = () => {
    if (itemRef.current) {
      const rect = itemRef.current.getBoundingClientRect()
      setCoords({ top: rect.top + rect.height / 2 })
    }
    onHover(hoverId)
  }

  return (
    <>
      <button
        ref={itemRef}
        type="button"
        onClick={onClick}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={onLeave}
        title={title}
        aria-label={ariaLabel || title}
        style={buttonStyle}
      >
        {children}
      </button>

      {isHovered && (
        <div
          role="tooltip"
          onMouseEnter={() => onHover(hoverId)}
          onMouseLeave={onLeave}
          onClick={onTooltipClick}
          style={{
            ...cardSurfaceStyle,
            position: 'fixed',
            left: '88px',
            top: `${coords.top}px`,
            transform: 'translateY(-50%)',
            zIndex: 1000,
            display: 'flex',
            flexDirection: 'column',
            pointerEvents: 'auto',
            ...tooltipStyle,
          }}
        >
          {/* Transparent bridge spanning the gap between sidebar button and floating card */}
          <div style={{ position: 'absolute', top: 0, bottom: 0, left: '-22px', width: '22px', background: 'transparent' }} />
          {tooltipContent}
        </div>
      )}
    </>
  )
}

function FileTooltipFooter({ state, downloadState, onDownload }) {
  if (state.comparing) {
    return (
      <div style={{ marginTop: '2px' }}>
        {state.inSlot ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
            <div style={{
              display: 'inline-block', fontSize: '10.5px', fontWeight: 700,
              color: 'var(--teal-text)', background: 'var(--teal-light)',
              border: '1px solid var(--teal)', borderRadius: '5px', padding: '2px 7px', width: 'fit-content',
            }}>
              {state.slotBadge}
            </div>
            <div style={{ fontSize: '10px', color: 'var(--text-muted)' }}>
              Click to remove from comparison
            </div>
          </div>
        ) : (
          <div style={{ fontSize: '10.5px', color: state.comparable ? 'var(--teal-text)' : 'var(--text-muted)', fontWeight: state.comparable ? 600 : 400 }}>
            {state.comparable ? 'Click to add to comparison' : 'Cannot compare with current selection'}
          </div>
        )}
      </div>
    )
  }

  return (
    <div style={{
      display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px',
      marginTop: '4px', paddingTop: '4px', borderTop: '1px solid var(--border)',
    }}>
      <span style={{ fontSize: '11px', color: state.isFocused ? 'var(--teal-text)' : 'var(--text-secondary)', fontWeight: 600 }}>
        {state.isFocused ? 'Currently open' : 'Click to open'}
      </span>
      <button
        type="button"
        className="sidebar-download-btn"
        onClick={onDownload}
        title="Download CSV"
        style={{
          background: 'none', border: 'none', cursor: 'pointer', padding: '2px 4px',
          color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '4px',
          fontSize: '10.5px', borderRadius: '4px', lineHeight: 1,
        }}
      >
        {downloadState === 'downloading' ? <span>Downloading…</span> : (
          <>
            <DownloadIcon size={11} />
            <span>{downloadState || 'Download'}</span>
          </>
        )}
      </button>
    </div>
  )
}

const CollapsedFileItem = memo(function CollapsedFileItem({ hoverId, isHovered, onHover, onLeave, ...itemProps }) {
  const { state, downloadState, handleDownload, handleActivate, tag, title, subtitle } = useArtifactItem(itemProps)

  return (
    <CollapsedTooltipItem
      hoverId={hoverId}
      title={title}
      ariaLabel={`Open ${title}`}
      onClick={handleActivate}
      isHovered={isHovered}
      onHover={onHover}
      onLeave={onLeave}
      onTooltipClick={handleActivate}
      buttonStyle={{
        width: '34px', height: '34px', borderRadius: '8px', position: 'relative',
        background: 'var(--teal-light)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        cursor: state.blocked ? 'not-allowed' : 'pointer',
        opacity: state.blocked ? 0.45 : 1,
        overflow: 'hidden',
        border: `1.5px solid ${state.highlighted ? 'var(--teal)' : 'var(--border)'}`,
        padding: 0, flexShrink: 0,
        transition: 'transform 0.15s, box-shadow 0.15s, border-color 0.15s',
        boxShadow: isHovered ? 'var(--shadow-sm)' : 'none',
      }}
      tooltipStyle={{
        borderColor: state.highlighted ? 'var(--teal)' : 'var(--border)',
        padding: '10px 14px', gap: '5px', maxWidth: '260px', minWidth: '180px',
        cursor: state.blocked ? 'not-allowed' : 'pointer',
        opacity: state.blocked ? 0.6 : 1,
        whiteSpace: 'normal',
      }}
      tooltipContent={(
        <>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <span style={{ ...tagBadgeStyle, padding: '2px 5px', borderRadius: '4px' }}>{tag}</span>
            <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-primary)', ...ellipsisStyle }}>{title}</span>
          </div>
          <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{subtitle}</div>
          <FileTooltipFooter state={state} downloadState={downloadState} onDownload={handleDownload} />
        </>
      )}
    >
      <span style={{ fontSize: '9px', fontWeight: 800, letterSpacing: '0.02em', color: 'var(--teal-text)', userSelect: 'none' }}>
        {tag}
      </span>
      {state.inSlot && <div style={{ ...sessionDotStyle(true), position: 'absolute', top: '2px', right: '2px' }} />}
    </CollapsedTooltipItem>
  )
})

const CollapsedSessionItem = memo(function CollapsedSessionItem({
  id,
  hoverId,
  isActive,
  title,
  status,
  onSwitch,
  isHovered,
  onHover,
  onLeave,
}) {
  return (
    <CollapsedTooltipItem
      hoverId={hoverId}
      title={title}
      onClick={() => onSwitch(id)}
      isHovered={isHovered}
      onHover={onHover}
      onLeave={onLeave}
      buttonStyle={{
        width: '34px', height: '34px', borderRadius: '8px', border: 'none',
        background: isActive ? 'var(--teal-light)' : isHovered ? 'var(--bg-secondary)' : 'transparent',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        cursor: 'pointer', padding: 0, flexShrink: 0,
        transition: 'background 0.15s', position: 'relative',
      }}
      tooltipStyle={{ padding: '8px 12px', gap: '2px', maxWidth: '240px', minWidth: '140px' }}
      tooltipContent={(
        <>
          <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-primary)', ...ellipsisStyle }}>{title}</div>
          <div style={{ fontSize: '10.5px', color: 'var(--text-muted)' }}>
            {isActive ? 'Current analysis' : (STATUS_LABEL[status] || 'Click to open')}
          </div>
        </>
      )}
    >
      <span style={sessionDotStyle(isActive)} />
      {!isActive && status && (
        <span style={{ position: 'absolute', top: '4px', right: '4px' }}>
          <TurnStatusDot status={status} />
        </span>
      )}
    </CollapsedTooltipItem>
  )
})

const emptyLabelStyle = { fontSize: '9px', color: 'var(--text-muted)', textAlign: 'center', padding: '6px 4px', userSelect: 'none' }

export const CollapsedSectionContent = memo(function CollapsedSectionContent({
  nav,
  sessions,
  threadId,
  turnStatus,
  onSwitch,
  artifacts,
  focusedOutput,
  onFocusOutput,
  compareMode,
  compareSelection,
  onToggleCompareSlot,
}) {
  const { hoveredItemId, onHover, onLeave } = useHoverTooltip()

  return (
    <div style={{
      flex: 1, width: '100%', overflowY: 'auto', overflowX: 'hidden',
      display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '6px',
    }}>
      {nav === 'files' && (
        artifacts.length === 0 ? (
          <div style={emptyLabelStyle}>
            No files
          </div>
        ) : (
          artifacts.map((artifact, i) => {
            const id = artifact.id || `file-${i}`
            return (
              <CollapsedFileItem
                key={id}
                hoverId={id}
                artifact={artifact}
                focusedOutput={focusedOutput}
                onFocusOutput={onFocusOutput}
                compareMode={compareMode}
                compareSelection={compareSelection}
                onToggleCompareSlot={onToggleCompareSlot}
                isHovered={hoveredItemId === id}
                onHover={onHover}
                onLeave={onLeave}
              />
            )
          })
        )
      )}

      {nav === 'chats' && sessions.map((session, i) => {
        const item = normalizeSession(session, i, threadId, turnStatus)
        const hoverId = `session-${item.id}`
        return (
          <CollapsedSessionItem
            key={item.id}
            {...item}
            hoverId={hoverId}
            onSwitch={onSwitch}
            isHovered={hoveredItemId === hoverId}
            onHover={onHover}
            onLeave={onLeave}
          />
        )
      })}

      {nav === 'connectors' && (
        <div style={emptyLabelStyle}>
          No connections
        </div>
      )}
    </div>
  )
})
