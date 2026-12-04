
import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from '../../lib/supabaseClient'

interface AuthGateProps {
  children: ReactNode
}

export default function AuthGate({ children }: AuthGateProps) {
  const [session, setSession] = useState<Session | null>(null)
  const [loading, setLoading] = useState(true)
  const [signingIn, setSigningIn] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')

  useEffect(() => {
    supabase.auth.getSession().then(({ data, error }) => {
      if (error) {
        setErrorMessage(error.message)
      }

      setSession(data.session)
      setLoading(false)
    })

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession)
      setLoading(false)
    })

    return () => subscription.unsubscribe()
  }, [])

  const signInWithGoogle = async () => {
    setSigningIn(true)
    setErrorMessage('')

    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: window.location.origin,
      },
    })

    if (error) {
      setErrorMessage(error.message)
      setSigningIn(false)
    }
  }

  const signOut = async () => {
    const { error } = await supabase.auth.signOut()

    if (error) {
      setErrorMessage(error.message)
    }
  }

  if (loading) {
    return (
      <div style={styles.screen}>
        <div style={styles.card}>
          <h2>LandTech</h2>
          <p>Checking your session...</p>
        </div>
      </div>
    )
  }

  if (!session) {
    return (
      <div style={styles.screen}>
        <div style={styles.card}>
          <div style={styles.logo}>
            <span>🌐</span>
          </div>

          <p style={styles.kicker}>LAND INTELLIGENCE PLATFORM</p>

          <h1 style={styles.heading}>Welcome to LandTech</h1>

          <p style={styles.description}>
            Sign in securely with your Google account to access
            the Digital Survey and Resurvey Management System.
          </p>

          <button
            type="button"
            onClick={signInWithGoogle}
            disabled={signingIn}
            style={styles.googleButton}
          >
            <span style={styles.googleIcon}>G</span>
            {signingIn ? 'Connecting...' : 'Continue with Google'}
          </button>

          {errorMessage && (
            <p style={styles.error}>{errorMessage}</p>
          )}

          <p style={styles.footer}>
            Secure authentication powered by Supabase
          </p>
        </div>
      </div>
    )
  }

  return (
    <>
      {children}

      <button
        type="button"
        onClick={signOut}
        style={styles.logoutButton}
        title="Sign out of LandTech"
      >
        Sign out
      </button>

      {errorMessage && (
        <div style={styles.errorToast}>{errorMessage}</div>
      )}
    </>
  )
}

const styles: Record<string, React.CSSProperties> = {
  screen: {
    minHeight: '100vh',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    background: '#f4f7f5',
    padding: '24px',
    fontFamily: 'Arial, sans-serif',
  },
  card: {
    width: '100%',
    maxWidth: '430px',
    background: '#ffffff',
    padding: '42px 34px',
    borderRadius: '20px',
    textAlign: 'center',
    boxShadow: '0 15px 50px rgba(0,0,0,0.08)',
  },
  logo: {
    width: '64px',
    height: '64px',
    borderRadius: '18px',
    background: '#e8f3ec',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    margin: '0 auto 22px',
    fontSize: '30px',
  },
  kicker: {
    fontSize: '11px',
    fontWeight: 700,
    letterSpacing: '2px',
    color: '#32845b',
  },
  heading: {
    fontSize: '28px',
    color: '#183b2c',
    margin: '14px 0',
  },
  description: {
    color: '#718078',
    fontSize: '14px',
    lineHeight: 1.7,
    marginBottom: '30px',
  },
  googleButton: {
    width: '100%',
    minHeight: '52px',
    border: '1px solid #dce4df',
    borderRadius: '10px',
    background: '#ffffff',
    color: '#26352d',
    fontSize: '15px',
    fontWeight: 600,
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '12px',
  },
  googleIcon: {
    fontSize: '20px',
    fontWeight: 700,
    color: '#4285F4',
  },
  error: {
    color: '#d32f2f',
    fontSize: '13px',
    marginTop: '16px',
  },
  footer: {
    fontSize: '11px',
    color: '#929c96',
    marginTop: '28px',
  },
  logoutButton: {
    position: 'fixed',
    right: '18px',
    bottom: '18px',
    zIndex: 9999,
    padding: '10px 16px',
    borderRadius: '9px',
    border: '1px solid #dce4df',
    background: '#ffffff',
    color: '#26352d',
    cursor: 'pointer',
    boxShadow: '0 3px 12px rgba(0,0,0,0.12)',
  },
  errorToast: {
    position: 'fixed',
    bottom: '70px',
    right: '18px',
    zIndex: 10000,
    background: '#fff0f0',
    color: '#b42318',
    padding: '12px 16px',
    borderRadius: '8px',
    fontSize: '13px',
  },
}
