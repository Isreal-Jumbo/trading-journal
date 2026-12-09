import { useEffect, useState, type FormEvent } from 'react'
import type { Session, User } from '@supabase/supabase-js'
import { supabase } from './lib/supabase'

type AuthMode = 'sign-in' | 'sign-up'

async function ensureProfile(user: User) {
  const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'
  const displayName = user.user_metadata?.display_name

  const { error } = await supabase.from('profiles').upsert(
    {
      id: user.id,
      timezone,
      display_name: typeof displayName === 'string' ? displayName : null,
    },
    { onConflict: 'id', ignoreDuplicates: true },
  )

  if (error) throw error
}

function App() {
  const [session, setSession] = useState<Session | null>(null)
  const [authReady, setAuthReady] = useState(false)
  const [profileReady, setProfileReady] = useState(false)
  const [profileError, setProfileError] = useState('')

  useEffect(() => {
    let mounted = true
    const { data: authListener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (mounted) setSession(nextSession)
    })

    void supabase.auth.getSession().then(({ data, error }) => {
      if (!mounted) return
      if (error) setProfileError('We could not restore your sign-in. Please refresh the page.')
      setSession(data.session)
      setAuthReady(true)
    })

    return () => {
      mounted = false
      authListener.subscription.unsubscribe()
    }
  }, [])

  useEffect(() => {
    if (!session?.user) {
      setProfileReady(false)
      return
    }

    let mounted = true
    setProfileReady(false)
    setProfileError('')
    void ensureProfile(session.user)
      .then(() => {
        if (mounted) setProfileReady(true)
      })
      .catch(() => {
        if (mounted) {
          setProfileReady(true)
          setProfileError('Your account is signed in, but we could not finish setting up your profile.')
        }
      })

    return () => {
      mounted = false
    }
  }, [session?.user])

  if (!authReady) {
    return <main className="grid min-h-screen place-items-center bg-[#f5f7fa] text-sm text-slate-600">Loading your journal…</main>
  }

  return session ? (
    <Dashboard
      email={session.user.email ?? 'Signed-in user'}
      profileReady={profileReady}
      profileError={profileError}
      onSignOut={() => supabase.auth.signOut()}
    />
  ) : (
    <AuthScreen />
  )
}

function AuthScreen() {
  const [mode, setMode] = useState<AuthMode>('sign-up')
  const [displayName, setDisplayName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')
  const [successMessage, setSuccessMessage] = useState('')

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setBusy(true)
    setErrorMessage('')
    setSuccessMessage('')

    try {
      if (mode === 'sign-up') {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: { display_name: displayName.trim() || null },
            emailRedirectTo: window.location.origin,
          },
        })
        if (error) throw error

        if (data.session && data.user) {
          await ensureProfile(data.user)
        } else {
          setSuccessMessage('Check your email for a confirmation link, then return here to sign in.')
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password })
        if (error) throw error
      }
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Something went wrong. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  function changeMode(nextMode: AuthMode) {
    setMode(nextMode)
    setErrorMessage('')
    setSuccessMessage('')
  }

  return (
    <main className="min-h-screen bg-[#f5f7fa] text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center gap-3 px-5 py-4 sm:px-8">
          <div aria-hidden="true" className="flex size-9 items-center justify-center rounded-xl bg-slate-900 text-sm font-semibold text-white">TJ</div>
          <span className="text-sm font-semibold tracking-tight">Trading Journal</span>
        </div>
      </header>

      <section className="mx-auto grid min-h-[calc(100vh-73px)] max-w-7xl items-center gap-12 px-5 py-12 sm:px-8 lg:grid-cols-[1fr_420px] lg:gap-20">
        <div className="max-w-2xl">
          <p className="mb-4 text-sm font-medium text-emerald-700">A clearer view of your trading</p>
          <h1 className="text-4xl font-semibold tracking-tight text-slate-950 sm:text-5xl">
            Make every trade easier to learn from.
          </h1>
          <p className="mt-5 max-w-xl text-base leading-7 text-slate-600">
            Record your decisions, review your trading days, and understand your results over time.
          </p>
          <div className="mt-9 grid gap-4 sm:grid-cols-2">
            <Feature title="Your trades, together" description="Keep each closed trade and its notes in one private journal." />
            <Feature title="Results in your currency" description="Use the realized profit or loss you enter. No guessed instrument values or currency conversion." />
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <div className="mb-7">
            <p className="text-sm font-medium text-emerald-700">Your private workspace</p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight">
              {mode === 'sign-up' ? 'Create your account' : 'Welcome back'}
            </h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              {mode === 'sign-up' ? 'Start with a free account. Your journal belongs to you.' : 'Sign in to continue to your journal.'}
            </p>
          </div>

          <form className="space-y-4" onSubmit={handleSubmit}>
            {mode === 'sign-up' && (
              <label className="block text-sm font-medium text-slate-700">
                Name <span className="font-normal text-slate-400">(optional)</span>
                <input
                  autoComplete="name"
                  className="mt-2 w-full rounded-xl border border-slate-300 px-3.5 py-3 text-sm outline-none transition focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
                  maxLength={100}
                  onChange={(event) => setDisplayName(event.target.value)}
                  placeholder="Your name"
                  value={displayName}
                />
              </label>
            )}
            <label className="block text-sm font-medium text-slate-700">
              Email
              <input
                autoComplete="email"
                className="mt-2 w-full rounded-xl border border-slate-300 px-3.5 py-3 text-sm outline-none transition focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@example.com"
                required
                type="email"
                value={email}
              />
            </label>
            <label className="block text-sm font-medium text-slate-700">
              Password
              <input
                autoComplete={mode === 'sign-up' ? 'new-password' : 'current-password'}
                className="mt-2 w-full rounded-xl border border-slate-300 px-3.5 py-3 text-sm outline-none transition focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
                minLength={8}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="At least 8 characters"
                required
                type="password"
                value={password}
              />
            </label>

            {errorMessage && <p className="rounded-xl bg-rose-50 px-3.5 py-3 text-sm text-rose-700" role="alert">{errorMessage}</p>}
            {successMessage && <p className="rounded-xl bg-emerald-50 px-3.5 py-3 text-sm text-emerald-800" role="status">{successMessage}</p>}

            <button
              className="flex w-full items-center justify-center rounded-xl bg-emerald-700 px-4 py-3 text-sm font-semibold text-white transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-60"
              disabled={busy}
              type="submit"
            >
              {busy ? 'Please wait…' : mode === 'sign-up' ? 'Create account' : 'Sign in'}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-slate-600">
            {mode === 'sign-up' ? 'Already have an account?' : 'New to the journal?'}{' '}
            <button
              className="font-semibold text-emerald-800 underline-offset-4 hover:underline"
              onClick={() => changeMode(mode === 'sign-up' ? 'sign-in' : 'sign-up')}
              type="button"
            >
              {mode === 'sign-up' ? 'Sign in' : 'Create an account'}
            </button>
          </p>
          <p className="mt-5 text-center text-xs leading-5 text-slate-500">
            Your account keeps your journal private. You can change your timezone in settings later.
          </p>
        </div>
      </section>
    </main>
  )
}

function Feature({ title, description }: { title: string; description: string }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5">
      <h2 className="text-sm font-semibold text-slate-900">{title}</h2>
      <p className="mt-2 text-sm leading-6 text-slate-600">{description}</p>
    </div>
  )
}

function Dashboard({
  email,
  profileReady,
  profileError,
  onSignOut,
}: {
  email: string
  profileReady: boolean
  profileError: string
  onSignOut: () => Promise<unknown>
}) {
  return (
    <main className="min-h-screen bg-[#f5f7fa] text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 sm:px-8">
          <div className="flex items-center gap-3">
            <div aria-hidden="true" className="flex size-9 items-center justify-center rounded-xl bg-slate-900 text-sm font-semibold text-white">TJ</div>
            <span className="text-sm font-semibold tracking-tight">Trading Journal</span>
          </div>
          <button className="rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100" onClick={() => void onSignOut()}>
            Sign out
          </button>
        </div>
      </header>
      <section className="mx-auto max-w-7xl px-5 py-12 sm:px-8">
        <p className="text-sm font-medium text-emerald-700">Your journal</p>
        <div className="mt-2 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl font-semibold tracking-tight text-slate-950">Welcome to your workspace</h1>
            <p className="mt-2 text-sm text-slate-600">Signed in as {email}</p>
          </div>
          <span className="rounded-full bg-white px-3 py-1.5 text-xs font-medium text-slate-600 ring-1 ring-slate-200">
            {profileReady ? 'Account ready' : 'Setting up your account…'}
          </span>
        </div>
        {profileError && <p className="mt-5 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800" role="status">{profileError}</p>}
        <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <h2 className="text-lg font-semibold">Your journal foundation is ready</h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">
            Next we’ll add your trading pairs and closed trades, then build the calendar and performance summaries from the results you record.
          </p>
        </div>
      </section>
    </main>
  )
}

export default App
