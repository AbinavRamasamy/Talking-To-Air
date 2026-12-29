import { useState, useRef, useEffect } from 'react'
import Chevron from '../shared/Chevron.jsx'
import { PANEL_HEADER_HEIGHT } from '../../utils/panelLayout.js'
import ChatEmptyState from './ChatEmptyState.jsx'
import { LoadingMessage, MessageBubble } from './MessageBubble.jsx'

const alertBannerStyle = {
  margin: '14px 20px 0', padding: '10px 12px',
  border: '1px solid var(--error-border)', borderRadius: '8px',
  background: 'var(--error-bg)', color: 'var(--error)',
  display: 'flex', justifyContent: 'space-between', gap: '12px',
  fontSize: '13px', lineHeight: 1.45,
}

export default function Chat({
  messages, loading, error, chatTitle, onSend, onAbort, onClearError,
  historyError, onRetryHistory, onReloadSession,
  focusedOutput, onFocusOutput,
  compareMode = 'off', compareSelection = [], onToggleCompareSlot,
  onCollapse,
}) {
  const [input, setInput] = useState('')
  const scrollContainerRef = useRef(null)
  const textareaRef = useRef(null)

  const [capFullHint, setCapFullHint] = useState(false)
  const capFullTimeoutRef = useRef(null)
  const showCapFullHint = () => {
    setCapFullHint(true)
    if (capFullTimeoutRef.current) clearTimeout(capFullTimeoutRef.current)
    capFullTimeoutRef.current = setTimeout(() => setCapFullHint(false), 2400)
  }
  useEffect(() => () => {
    if (capFullTimeoutRef.current) clearTimeout(capFullTimeoutRef.current)
  }, [])

  useEffect(() => {
    const el = scrollContainerRef.current
    if (el) el.scrollTop = el.scrollHeight
  }, [messages, loading])

  const handleSend = async (text) => {
    const msg = (text || input).trim()
    if (!msg) return
    setInput('')
    if (textareaRef.current) textareaRef.current.style.height = 'auto'
    if (await onSend(msg) === false) setInput(msg)
  }

  const handleKey = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      if (!loading) handleSend()
    }
  }

  const handleInput = (e) => {
    setInput(e.target.value)
    e.target.style.height = 'auto'
    e.target.style.height = Math.min(e.target.scrollHeight, 140) + 'px'
  }

  const isEmpty = messages.length === 0
  const canSend = Boolean(input.trim())
  const visibleError = error?.startsWith('Failed to delete session')
    ? error
    : `Request failed: ${error}`

  let lastAssistantIdx = -1
  for (let idx = messages.length - 1; idx >= 0; idx--) {
    if (messages[idx]?.role === 'assistant') {
      lastAssistantIdx = idx
      break
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
      <div style={{
        height: `${PANEL_HEADER_HEIGHT}px`, padding: '0 20px',
        borderBottom: '1px solid var(--border)', background: 'var(--bg-card)',
        flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        gap: '8px', boxSizing: 'border-box',
      }}>
        <span style={{
          fontSize: '15px', fontWeight: '800', color: 'var(--text-primary)',
          overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
        }}>
          {chatTitle || 'New analysis'}
        </span>
        {onCollapse && (
          <button
            type="button"
            onClick={onCollapse}
            title="Collapse chat"
            aria-label="Collapse chat"
            style={{
              background: 'transparent', border: 'none', padding: '4px', cursor: 'pointer',
              display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
              color: 'var(--text-muted)', borderRadius: '6px', transition: 'color 0.15s, background 0.15s',
            }}
            onMouseEnter={e => { e.currentTarget.style.color = 'var(--text-primary)'; e.currentTarget.style.background = 'var(--bg-secondary)' }}
            onMouseLeave={e => { e.currentTarget.style.color = 'var(--text-muted)'; e.currentTarget.style.background = 'transparent' }}
          >
            <Chevron direction="left" size={14} />
          </button>
        )}
      </div>

      <div ref={scrollContainerRef} style={{ flex: 1, minHeight: 0, overflowY: 'auto', display: 'flex', flexDirection: 'column' }}>
        {error && (
          <div style={{ ...alertBannerStyle, alignItems: 'flex-start' }}>
            <span>{visibleError}</span>
            <button
              onClick={onClearError}
              aria-label="Dismiss error"
              style={{ border: 'none', background: 'transparent', color: 'var(--error)', cursor: 'pointer', fontSize: '16px', lineHeight: 1, padding: '0 2px' }}
            >
              X
            </button>
          </div>
        )}
        {historyError && (
          <div style={{ ...alertBannerStyle, alignItems: 'center' }}>
            <span>{historyError}</span>
            <button
              onClick={onRetryHistory}
              style={{
                border: '1px solid var(--error-border)', background: 'transparent', color: 'var(--error)',
                cursor: 'pointer', fontSize: '12px', fontWeight: 600, borderRadius: '100px', padding: '4px 10px', flexShrink: 0,
              }}
            >
              Retry
            </button>
          </div>
        )}
        {compareMode === 'active' && capFullHint && (
          <div style={{
            margin: '14px 20px 0', padding: '9px 12px', border: '1px solid var(--border)',
            borderRadius: '8px', background: 'var(--bg-secondary)', color: 'var(--text-secondary)', fontSize: '12.5px',
          }}>
            Compare grid full — remove one to add another.
          </div>
        )}
        {isEmpty ? (
          <ChatEmptyState onChipClick={handleSend} />
        ) : (
          <div style={{ padding: '20px 20px 8px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {messages.map((msg, i) =>
              msg.isLoading ? (
                <LoadingMessage
                  key={i}
                  toolCalls={msg.toolCalls}
                  statusMessage={msg.statusMessage}
                  workflowStage={msg.workflowStage}
                  startedAt={msg.startedAt}
                />
              ) : (
                <MessageBubble
                  key={i}
                  msg={msg}
                  onFollowupClick={handleSend}
                  focusedOutput={focusedOutput}
                  onFocusOutput={onFocusOutput}
                  compareMode={compareMode}
                  compareSelection={compareSelection}
                  onToggleCompareSlot={onToggleCompareSlot}
                  onCompareCapFull={showCapFullHint}
                  onReloadSession={onReloadSession}
                  isLatestAssistant={i === lastAssistantIdx}
                />
              )
            )}
            <div style={{ height: '8px' }} />
          </div>
        )}
      </div>

      <div style={{ padding: '12px 16px 16px', background: 'var(--bg-primary)', flexShrink: 0 }}>
        <div
          style={{
            display: 'flex', alignItems: 'flex-end', gap: '8px',
            background: 'var(--bg-card)', border: '1px solid var(--border)',
            borderRadius: '18px', padding: '8px 8px 8px 18px',
            boxShadow: 'var(--shadow-md)', maxWidth: '760px', margin: '0 auto', transition: 'border-color 0.15s',
          }}
          onFocusCapture={e => { e.currentTarget.style.borderColor = 'var(--border-hover)' }}
          onBlurCapture={e => { e.currentTarget.style.borderColor = 'var(--border)' }}
        >
          <textarea
            ref={textareaRef}
            value={input}
            onChange={handleInput}
            onKeyDown={handleKey}
            placeholder="Ask about air quality data…"
            rows={1}
            style={{
              flex: 1, background: 'transparent', border: 'none', outline: 'none',
              color: 'var(--text-primary)', fontSize: '13.5px', fontFamily: 'var(--font)', lineHeight: '1.6',
              resize: 'none', minHeight: '24px', maxHeight: '140px', overflowY: 'auto', paddingTop: '2px', paddingBottom: '2px',
            }}
          />
          <button
            onClick={() => (loading ? onAbort() : handleSend())}
            disabled={!loading && !canSend}
            aria-label={loading ? 'Stop request' : 'Send message'}
            style={{
              width: '34px', height: '34px', borderRadius: '50%', flexShrink: 0,
              background: loading || canSend ? 'var(--accent)' : 'var(--bg-tertiary)',
              color: loading || canSend ? 'var(--accent-text)' : 'var(--text-hint)',
              border: 'none', cursor: loading || canSend ? 'pointer' : 'not-allowed',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              transition: 'background 0.15s, color 0.15s, transform 0.1s', fontSize: '16px',
            }}
            onMouseDown={e => { if (loading || canSend) e.currentTarget.style.transform = 'scale(0.93)' }}
            onMouseUp={e => { e.currentTarget.style.transform = 'scale(1)' }}
          >
            {loading ? (
              <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <rect x="6" y="6" width="12" height="12" rx="2"/>
              </svg>
            ) : (
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <line x1="12" y1="19" x2="12" y2="5"/><polyline points="5 12 12 5 19 12"/>
              </svg>
            )}
          </button>
        </div>
      </div>

      <style>{`
        @keyframes wm-bounce {
          0%, 80%, 100% { transform: translateY(0); opacity: 0.5; }
          40%            { transform: translateY(-5px); opacity: 1; }
        }
        @keyframes wm-fadein {
          from { opacity: 0; transform: translateY(10px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        @keyframes wm-spin {
          from { transform: rotate(0deg); }
          to   { transform: rotate(360deg); }
        }
        textarea::placeholder { color: var(--text-hint); }
        .msg-bubble p:last-child,
        .msg-bubble ul:last-child,
        .msg-bubble ol:last-child { margin-bottom: 0; }
        .katex { font-size: 1em; }
      `}</style>
    </div>
  )
}
