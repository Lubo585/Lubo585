import type { Session, SupabaseClient } from '@supabase/supabase-js'
import { LoaderCircle } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { HashRouter, Navigate, Route, Routes } from 'react-router'
import { ConfirmProvider } from './components/confirm'
import { Layout } from './components/Layout'
import type { Backend } from './data/backend'
import { createLocalBackend } from './data/localBackend'
import { createSupabaseBackend } from './data/supabaseBackend'
import { supabase } from './data/supabaseClient'
import { Companies } from './pages/Companies'
import { Dashboard } from './pages/Dashboard'
import { GoalDetail } from './pages/GoalDetail'
import { Goals } from './pages/Goals'
import { Login } from './pages/Login'
import { ProjectDetail } from './pages/ProjectDetail'
import { Projects } from './pages/Projects'
import { Settings } from './pages/Settings'
import { Tasks } from './pages/Tasks'
import { AccountContext, type Account } from './state/account'
import { ProfileContext, type Profile } from './state/profile'
import { IMAGE_CACHE } from './state/store'
import { StoreProvider } from './state/StoreProvider'
import { ToastProvider } from './state/toast'

function Shell({ backend }: { backend: Backend }) {
  return (
    <StoreProvider backend={backend}>
      <ConfirmProvider>
        <HashRouter>
          <Routes>
            <Route element={<Layout />}>
              <Route index element={<Dashboard />} />
              <Route path="ulohy" element={<Tasks />} />
              <Route path="projekty" element={<Projects />} />
              <Route path="projekty/:id" element={<ProjectDetail />} />
              <Route path="ciele" element={<Goals />} />
              <Route path="ciele/:id" element={<GoalDetail />} />
              <Route path="firmy" element={<Companies />} />
              <Route path="nastavenia" element={<Settings />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Route>
          </Routes>
        </HashRouter>
      </ConfirmProvider>
    </StoreProvider>
  )
}

function authMessage(message: string): string {
  if (/invalid login credentials/i.test(message)) return 'Nesprávny e-mail alebo heslo.'
  if (/email not confirmed/i.test(message)) return 'E-mail ešte nie je potvrdený.'
  if (/rate limit|too many/i.test(message)) return 'Príliš veľa pokusov. Skúste to o chvíľu.'
  if (/failed to fetch|network/i.test(message)) return 'Server je nedostupný. Skontrolujte pripojenie.'
  if (/password/i.test(message)) return 'Heslo nevyhovuje požiadavkám (príliš krátke alebo rovnaké ako predtým).'
  return 'Prihlásenie sa nepodarilo. Skúste to znova.'
}

function CloudApp({ client }: { client: SupabaseClient }) {
  // undefined = ešte zisťujeme uloženú reláciu
  const [session, setSession] = useState<Session | null | undefined>(undefined)

  useEffect(() => {
    void client.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = client.auth.onAuthStateChange((_event, next) => setSession(next))
    return () => data.subscription.unsubscribe()
  }, [client])

  const userId = session?.user.id
  const email = session?.user.email ?? ''
  const backend = useMemo(() => (userId ? createSupabaseBackend(client, userId) : null), [client, userId])

  const account = useMemo<Account | null>(() => {
    if (!backend) return null
    return {
      email,
      async signOut() {
        // Uložená kópia údajov nemá po odhlásení v zariadení zostať.
        backend.clearCache()
        if (typeof caches !== 'undefined') await caches.delete(IMAGE_CACHE).catch(() => false)
        await client.auth.signOut()
      },
      async changePassword(password) {
        const { error } = await client.auth.updateUser({ password })
        return error ? authMessage(error.message) : null
      },
    }
  }, [backend, client, email])

  const displayName = String((session?.user.user_metadata as { display_name?: unknown } | undefined)?.display_name ?? '')
  const profile = useMemo<Profile>(
    () => ({
      name: displayName,
      async setName(name) {
        // Oslovenie je uložené pri účte, takže je rovnaké na všetkých zariadeniach.
        const { error } = await client.auth.updateUser({ data: { display_name: name } })
        return error ? 'Oslovenie sa nepodarilo uložiť. Skúste to znova.' : null
      },
    }),
    [client, displayName],
  )

  if (session === undefined) {
    return (
      <div className="flex min-h-dvh items-center justify-center text-muted">
        <LoaderCircle size={20} className="animate-spin" aria-label="Načítavam" />
      </div>
    )
  }

  if (!backend || !account) {
    return (
      <Login
        onSignIn={async (loginEmail, password) => {
          const { error } = await client.auth.signInWithPassword({ email: loginEmail, password })
          return error ? authMessage(error.message) : null
        }}
      />
    )
  }

  return (
    <AccountContext.Provider value={account}>
      <ProfileContext.Provider value={profile}>
        <Shell key={userId} backend={backend} />
      </ProfileContext.Provider>
    </AccountContext.Provider>
  )
}

const localBackend = supabase ? null : createLocalBackend()
const DEMO_NAME_KEY = 'agenda.demo.name'

function DemoApp({ backend }: { backend: Backend }) {
  const [name, setNameState] = useState(() => localStorage.getItem(DEMO_NAME_KEY) ?? '')
  const profile = useMemo<Profile>(
    () => ({
      name,
      async setName(next) {
        localStorage.setItem(DEMO_NAME_KEY, next)
        setNameState(next)
        return null
      },
    }),
    [name],
  )
  return (
    <ProfileContext.Provider value={profile}>
      <Shell backend={backend} />
    </ProfileContext.Provider>
  )
}

export default function App() {
  return (
    <ToastProvider>
      {supabase ? <CloudApp client={supabase} /> : <DemoApp backend={localBackend!} />}
    </ToastProvider>
  )
}
