import { useState } from 'react'
import { parseWindow, windowError, windowString } from '../../utils/dateWindow.js'

const dateInputStyle = {
  minWidth: 0,
  height: '28px',
  fontSize: '10.5px',
  padding: '0 5px',
  width: '100%',
  border: '1px solid var(--border)',
  borderRadius: '7px',
  background: 'var(--bg-secondary)',
  color: 'var(--text-primary)',
  fontFamily: 'var(--font)',
}

function ModeButton({ active, onClick, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      style={{
        position: 'relative',
        zIndex: 2,
        flex: 1,
        height: '24px',
        fontSize: '11px',
        fontWeight: active ? 700 : 500,
        border: 'none',
        borderRadius: '6px',
        cursor: 'pointer',
        background: 'transparent',
        color: active ? 'var(--text-primary)' : 'var(--text-muted)',
        transition: 'color 0.18s ease',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {children}
    </button>
  )
}

function DateField({ label, value, min, onChange }) {
  return (
    <label style={{ display: 'flex', flexDirection: 'column', gap: '3px', minWidth: 0, fontSize: '10px', color: 'var(--text-muted)' }}>
      {label}
      <input
        type="date"
        value={value}
        min={min}
        onChange={event => onChange(event.target.value)}
        style={dateInputStyle}
      />
    </label>
  )
}

// A day or a range, picked from calendars. Only a complete, ordered window
// reaches `onChange`; anything else reports an empty window, which the
// coverage, granule and Retrieve actions already refuse.
export default function DateWindowPicker({ value, onChange }) {
  const initial = parseWindow(value)
  const [mode, setMode] = useState(initial.start && initial.start !== initial.end ? 'range' : 'day')
  const [start, setStart] = useState(initial.start)
  const [end, setEnd] = useState(initial.end)
  const error = mode === 'range' ? windowError(start, end) : null

  const emit = (nextMode, nextStart, nextEnd) => {
    if (nextMode === 'day') return onChange(windowString(nextStart, nextStart))
    if (!nextStart || !nextEnd || windowError(nextStart, nextEnd)) return onChange('')
    onChange(windowString(nextStart, nextEnd))
  }

  const pickMode = (nextMode) => {
    setMode(nextMode)
    emit(nextMode, start, end)
  }
  const pickStart = (next) => {
    setStart(next)
    emit(mode, next, end)
  }
  const pickEnd = (next) => {
    setEnd(next)
    emit(mode, start, next)
  }
  const clear = () => {
    setStart('')
    setEnd('')
    onChange('')
  }

  return (
    <div style={{ marginTop: '8px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
        <div
          role="group"
          aria-label="Time window"
          style={{
            flex: 1,
            position: 'relative',
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            padding: '2px',
            borderRadius: '8px',
            background: 'var(--bg-secondary)',
            border: '1px solid var(--border)',
            boxSizing: 'border-box',
          }}
        >
          {/* Sliding pill indicator */}
          <div
            style={{
              position: 'absolute',
              top: '2px',
              bottom: '2px',
              left: '2px',
              width: 'calc(50% - 2px)',
              background: 'var(--bg-card)',
              borderRadius: '6px',
              boxShadow: 'var(--shadow-sm)',
              transform: mode === 'range' ? 'translateX(100%)' : 'translateX(0%)',
              transition: 'transform 0.22s cubic-bezier(0.4, 0, 0.2, 1)',
              pointerEvents: 'none',
              zIndex: 1,
            }}
          />
          <ModeButton active={mode === 'day'} onClick={() => pickMode('day')}>Single day</ModeButton>
          <ModeButton active={mode === 'range'} onClick={() => pickMode('range')}>Date range</ModeButton>
        </div>
        {(start || end) && (
          <button
            type="button"
            onClick={clear}
            style={{ fontSize: '11px', background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: '0 2px' }}
          >
            Clear
          </button>
        )}
      </div>
      {mode === 'day' ? (
        <DateField label="Date" value={start} onChange={pickStart} />
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px' }}>
          <DateField label="From" value={start} onChange={pickStart} />
          <DateField label="To" value={end} min={start || undefined} onChange={pickEnd} />
        </div>
      )}
      {error && <div style={{ fontSize: '10.5px', color: 'var(--error)' }}>{error}</div>}
    </div>
  )
}
