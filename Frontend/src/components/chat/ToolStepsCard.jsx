import { useState } from 'react'
import Chevron from '../shared/Chevron.jsx'
import { toolStepsTitle } from '../../utils/toolSteps'

export function ToolStep({ tc }) {
  const [showArgs, setShowArgs] = useState(false)
  const argStr = tc.args ? JSON.stringify(tc.args, null, 2) : ''
  const hasArgs = argStr && argStr !== '{}'

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '7px', fontSize: '12px', color: 'var(--text-secondary)' }}>
        <span style={{ color: 'var(--teal)', fontWeight: 700, flexShrink: 0 }}>✓</span>
        <span
          onClick={() => hasArgs && setShowArgs(v => !v)}
          style={{ fontFamily: 'var(--font-mono)', cursor: hasArgs ? 'pointer' : 'default', userSelect: 'none' }}
        >
          {tc.name}()
        </span>
      </div>
      {showArgs && (
        <pre style={{
          margin: '0 0 0 20px', padding: '6px 8px',
          background: 'var(--bg-card)', borderRadius: '6px',
          fontSize: '10px', overflowX: 'auto',
          color: 'var(--text-secondary)', border: '1px solid var(--border)',
        }}>
          {argStr}
        </pre>
      )}
    </div>
  )
}

export function ToolStepsCard({ toolCalls, error }) {
  const [expanded, setExpanded] = useState(false)
  if (!toolCalls?.length) return null

  return (
    <div style={{
      border: '1px solid var(--border)', borderRadius: '10px',
      background: 'var(--bg-secondary)', overflow: 'hidden',
    }}>
      <div
        onClick={() => setExpanded(v => !v)}
        style={{ display: 'flex', alignItems: 'center', gap: '7px', padding: '9px 12px', cursor: 'pointer' }}
      >
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="var(--teal)" strokeWidth="2" style={{ flexShrink: 0 }}>
          <path d="M14.5 3.5a4 4 0 0 0-5.4 4.7L3 14.3v3.2h3.2l6.1-6.1a4 4 0 0 0 4.7-5.4l-2.9 2.9-2-2z" strokeLinejoin="round" />
        </svg>
        <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-secondary)', flex: 1 }}>
          {toolStepsTitle(toolCalls, error)}
        </span>
        <Chevron
          direction="down"
          size={12}
          style={{ color: 'var(--text-muted)', transform: expanded ? 'rotate(180deg)' : 'rotate(0deg)', transition: 'transform .15s' }}
        />
      </div>
      {expanded && (
        <div style={{ padding: '0 12px 11px 34px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
          {toolCalls.map((tc, i) => <ToolStep key={i} tc={tc} />)}
        </div>
      )}
    </div>
  )
}
