import { useEffect, useState } from 'react'
import { API_BASE } from '../../config.js'
import { starterMessage } from '../../utils/starterPrompts'

// Fetched from the backend's starter-prompt constant so examples stay in sync.
export default function ChatEmptyState({ onChipClick }) {
  const [starters, setStarters] = useState([])

  useEffect(() => {
    let cancelled = false
    fetch(`${API_BASE}/capabilities/starters`)
      .then(res => (res.ok ? res.json() : []))
      .then(data => { if (!cancelled) setStarters(Array.isArray(data) ? data : []) })
      .catch(() => { if (!cancelled) setStarters([]) })
    return () => { cancelled = true }
  }, [])

  return (
    <div style={{
      display: 'flex', flexDirection: 'column', alignItems: 'center',
      justifyContent: 'center', flex: 1, padding: '40px 24px 80px',
      animation: 'wm-fadein 0.35s ease both',
    }}>
      <div style={{
        width: '52px', height: '52px', borderRadius: '50%',
        background: 'var(--teal-light)', display: 'flex',
        alignItems: 'center', justifyContent: 'center', marginBottom: '18px',
      }}>
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--teal)" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="10"/>
          <path d="M2 12h4M18 12h4M12 2v4M12 18v4"/>
          <path d="M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M19.07 4.93l-2.83 2.83M7.76 16.24l-2.83 2.83"/>
        </svg>
      </div>

      <h1 style={{ fontWeight: '800', fontSize: '20px', color: 'var(--text-primary)', marginBottom: '8px', letterSpacing: '-0.01em' }}>
        Talking to Air
      </h1>
      <p style={{ fontSize: '13px', color: 'var(--text-muted)', textAlign: 'center', lineHeight: '1.7', marginBottom: '28px', maxWidth: '320px' }}>
        Ask about NO₂, ozone, HCHO, aerosol optical depth,<br/>
        or any other air quality data you can think of.
      </p>

      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', justifyContent: 'center' }}>
        {starters.map(starter => (
          <button
            key={starter.id}
            onClick={() => onChipClick(starterMessage(starter))}
            style={{
              padding: '7px 14px', borderRadius: '100px', fontSize: '12px', fontFamily: 'var(--font)',
              background: 'var(--bg-card)', border: '1px solid var(--border)', color: 'var(--text-secondary)', cursor: 'pointer',
              transition: 'border-color 0.15s, background 0.15s, color 0.15s',
            }}
            onMouseEnter={e => { e.currentTarget.style.borderColor = 'var(--teal)'; e.currentTarget.style.background = 'var(--teal-light)'; e.currentTarget.style.color = 'var(--teal-text)' }}
            onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.background = 'var(--bg-card)'; e.currentTarget.style.color = 'var(--text-secondary)' }}
          >
            {starter.label}
          </button>
        ))}
      </div>
    </div>
  )
}
