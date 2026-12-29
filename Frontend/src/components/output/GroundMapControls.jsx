import { useId, useMemo } from 'react'
import { getAQIColor } from './groundMonitorHelpers.js'

const GRADIENT_STOPS = [
  { offset: '0%', color: '#10b981' },
  { offset: '33%', color: '#f59e0b' },
  { offset: '66%', color: '#f97316' },
  { offset: '100%', color: '#ef4444' },
]

export function MapColorbar({ minVal, maxVal, units, title = 'EPA Ground Monitors' }) {
  const gradientId = `ground-colorbar-gradient-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`

  const ticks = useMemo(() => {
    const count = 5
    return Array.from({ length: count }, (_, i) => {
      const ratio = i / (count - 1)
      const v = minVal + ratio * (maxVal - minVal)
      const label = Number.isFinite(v) ? (v >= 10 ? v.toFixed(1) : v.toFixed(2)) : '—'
      return { ratio, value: v, label }
    })
  }, [minVal, maxVal])

  return (
    <div style={{
      position: 'absolute', left: 12, bottom: 12,
      background: 'rgba(255,255,255,0.92)', borderRadius: '6px',
      padding: '6px 10px 8px', boxShadow: 'var(--shadow-sm)', zIndex: 1, pointerEvents: 'auto',
    }}>
      <svg width={180} height={14} style={{ display: 'block' }}>
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="0">
            {GRADIENT_STOPS.map((stop, i) => (
              <stop key={i} offset={stop.offset} stopColor={stop.color} />
            ))}
          </linearGradient>
        </defs>
        <rect x={0} y={0} width={180} height={14} fill={`url(#${gradientId})`} rx={2} />
      </svg>
      <div style={{ display: 'flex', justifyContent: 'space-between', width: 180, marginTop: 3 }}>
        {ticks.map((tick, i) => (
          <span key={i} style={{ fontSize: '9px', color: '#333', fontFamily: 'var(--font)' }}>{tick.label}</span>
        ))}
      </div>
      {units && <div style={{ fontSize: '9px', color: '#555', textAlign: 'center', marginTop: 2 }}>{units}</div>}
      {title && <div style={{ fontSize: '8px', color: '#777', textAlign: 'center', marginTop: 2, fontStyle: 'italic' }}>{title}</div>}
    </div>
  )
}

export function PollutantSelector({ availableParameters, activeParamKey, radioGroupName, onSelectParam }) {
  if (!availableParameters.length) return null
  return (
    <div style={{
      display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px',
      background: 'var(--bg-secondary)', border: '1px solid var(--border)', borderRadius: '8px', padding: '8px 12px',
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
        <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-secondary)' }}>Ground Pollutant:</span>
        <span style={{ fontSize: '11px', color: 'var(--text-hint)' }}>(select to isolate specific parameter/units)</span>
      </div>
      <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
        {availableParameters.map(p => {
          const isSelected = activeParamKey === p.key
          return (
            <label
              key={p.key}
              style={{
                display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '4px 10px', borderRadius: '6px',
                fontSize: '12px', fontWeight: isSelected ? 700 : 500, cursor: 'pointer',
                background: isSelected ? 'var(--bg-card)' : 'transparent',
                border: `1px solid ${isSelected ? 'var(--teal)' : 'transparent'}`,
                color: isSelected ? 'var(--teal-text)' : 'var(--text-secondary)',
                boxShadow: isSelected ? 'var(--shadow-sm, 0 1px 2px rgba(0,0,0,0.06))' : 'none',
                transition: 'all 0.15s ease',
              }}
            >
              <input
                type="radio"
                name={radioGroupName}
                value={p.key}
                checked={isSelected}
                onChange={() => onSelectParam(p.key)}
                style={{ cursor: 'pointer', accentColor: 'var(--teal)' }}
              />
              <span>{p.label}</span>
              {p.unit && <span style={{ fontSize: '10px', opacity: 0.8, fontFamily: 'var(--font-mono)' }}>[{p.unit}]</span>}
            </label>
          )
        })}
      </div>
    </div>
  )
}

export function MonitorStationsList({ monitors, selectedSiteId, minVal, maxVal, onSelectMonitor }) {
  return (
    <div style={{
      background: 'var(--bg-secondary)', border: '1px solid var(--border)',
      borderRadius: '10px', padding: '12px 14px',
    }}>
      <div style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '8px' }}>
        Monitor stations — select to inspect
      </div>
      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
        {monitors.map(m => {
          const isSelected = selectedSiteId === m.site_id
          const color = getAQIColor(m.primaryVal, minVal, maxVal)
          return (
            <button
              key={m.site_id}
              type="button"
              onClick={() => onSelectMonitor(m)}
              style={{
                display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '11.5px',
                fontWeight: isSelected ? 700 : 500,
                color: isSelected ? 'var(--text-primary)' : 'var(--text-secondary)',
                background: isSelected ? 'var(--bg-card)' : 'var(--bg-primary)',
                border: `1px solid ${isSelected ? 'var(--teal)' : 'var(--border)'}`,
                borderRadius: '6px', padding: '5px 10px', cursor: 'pointer', whiteSpace: 'nowrap',
                transition: 'all 0.15s ease',
              }}
            >
              <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: color }} />
              <span>{m.displayName}</span>
              {m.primaryVal != null && (
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: '10.5px', opacity: 0.85 }}>
                  {m.primaryVal.toFixed(1)}
                </span>
              )}
            </button>
          )
        })}
      </div>
    </div>
  )
}
