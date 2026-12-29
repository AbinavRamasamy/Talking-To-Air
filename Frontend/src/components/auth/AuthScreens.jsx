import { useState } from 'react'
import { describeAuthError } from '../../utils/authSession'

const FIELD_STYLE = {
  height: '38px',
  border: '1px solid var(--border)',
  borderRadius: '6px',
  background: 'var(--bg-primary)',
  color: 'var(--text-primary)',
  padding: '0 10px',
}

const CENTERED_PAGE_STYLE = {
  minHeight: '100%',
  display: 'grid',
  placeItems: 'center',
  background: 'var(--bg-primary)',
  color: 'var(--text-primary)',
  padding: '24px',
}

// Sign-in only. There is no register tab: signup is invite-only and disabled
// in the Supabase project, so a register button could produce nothing but a
// rejection. Sign-in is by email.
export function LoginForm({ onSubmit, heading = 'Talking to Air', subtitle = 'Sign in to continue.' }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState(null)
  const [loading, setLoading] = useState(false)

  const submit = async (event) => {
    event.preventDefault()
    setLoading(true)
    setError(null)
    try {
      await onSubmit(email, password)
      // No setLoading(false) here: a successful sign-in unmounts this form,
      // either into the app or by closing the re-auth modal over it.
    } catch (err) {
      setError(describeAuthError(err))
      setLoading(false)
    }
  }

  return (
    <form onSubmit={submit} style={{
      width: 'min(100%, 360px)',
      display: 'flex',
      flexDirection: 'column',
      gap: '14px',
      padding: '22px',
      border: '1px solid var(--border)',
      borderRadius: '8px',
      background: 'var(--bg-card)',
    }}>
      <div>
        <h1 style={{ margin: '0 0 6px', fontSize: '22px', letterSpacing: 0 }}>{heading}</h1>
        <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '13px' }}>{subtitle}</p>
      </div>

      <label style={{ display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '12px', color: 'var(--text-muted)' }}>
        Email
        <input
          value={email}
          onChange={event => setEmail(event.target.value)}
          type="email"
          autoComplete="email"
          required
          style={FIELD_STYLE}
        />
      </label>

      <label style={{ display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '12px', color: 'var(--text-muted)' }}>
        Password
        <input
          value={password}
          onChange={event => setPassword(event.target.value)}
          type="password"
          autoComplete="current-password"
          required
          style={FIELD_STYLE}
        />
      </label>

      {error && <div style={{ color: 'var(--danger, #b42318)', fontSize: '13px' }}>{error}</div>}

      <button
        type="submit"
        disabled={loading}
        style={{
          height: '38px',
          border: 0,
          borderRadius: '6px',
          background: 'var(--teal)',
          color: 'white',
          cursor: loading ? 'not-allowed' : 'pointer',
          opacity: loading ? 0.75 : 1,
        }}
      >
        {loading ? 'Signing in...' : 'Sign in'}
      </button>
    </form>
  )
}

// Shown before there is an app to show: while the runtime auth config is in
// flight, while supabase-js restores a stored session, and when the config
// could not be fetched at all.
export function Splash({ heading, message, actionLabel, onAction }) {
  return (
    <div style={CENTERED_PAGE_STYLE}>
      <div style={{ textAlign: 'center', maxWidth: '420px' }}>
        {heading && <h1 style={{ margin: '0 0 8px', fontSize: '20px' }}>{heading}</h1>}
        <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '13px' }}>{message}</p>
        {onAction && (
          <button
            type="button"
            onClick={onAction}
            style={{
              marginTop: '16px', height: '34px', padding: '0 16px',
              border: '1px solid var(--border)', borderRadius: '6px',
              background: 'transparent', color: 'var(--text-primary)', cursor: 'pointer',
            }}
          >
            {actionLabel}
          </button>
        )}
      </div>
    </div>
  )
}

// Full-screen sign-in shown when there's no session at all.
export function AuthScreen({ onSignIn }) {
  return (
    <div style={CENTERED_PAGE_STYLE}>
      <LoginForm onSubmit={onSignIn} />
    </div>
  )
}

// An auth failure mid-analysis raises this over the preserved view rather
// than dropping the researcher to a blank login screen. Re-login resumes the
// same thread in place (the active thread id is deliberately not cleared), so
// a 40-minute session survives a lapsed token.
//
// It fires rarely: a 401 means the *refresh* token lapsed, not the access
// token, which supabase-js renews on its own.
export function SessionExpiredModal({ onSignIn }) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Session expired"
      style={{
        position: 'fixed',
        inset: 0,
        display: 'grid',
        placeItems: 'center',
        background: 'rgba(0, 0, 0, 0.55)',
        backdropFilter: 'blur(2px)',
        padding: '24px',
        zIndex: 1000,
      }}
    >
      <LoginForm
        onSubmit={onSignIn}
        heading="Session expired"
        subtitle="Sign in to continue — your work is right where you left it."
      />
    </div>
  )
}
