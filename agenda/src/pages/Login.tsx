import { LoaderCircle, LockKeyhole } from 'lucide-react'
import { useState, type FormEvent } from 'react'

export function Login({ onSignIn }: { onSignIn: (email: string, password: string) => Promise<string | null> }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError(null)
    const message = await onSignIn(email.trim(), password)
    if (message) {
      setError(message)
      setBusy(false)
    }
  }

  return (
    <div className="flex min-h-dvh items-center justify-center px-4 py-10">
      <div className="w-full max-w-sm">
        <div className="mb-6 flex flex-col items-center gap-3 text-center">
          <img src="./favicon.svg" alt="" className="size-14 rounded-2xl" />
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight">Agenda</h1>
            <p className="text-sm text-muted">Súkromná aplikácia – prihláste sa svojím účtom.</p>
          </div>
        </div>
        <form onSubmit={submit} className="card space-y-4 p-5">
          <div>
            <label className="label" htmlFor="login-email">
              E-mail
            </label>
            <input
              id="login-email"
              type="email"
              autoComplete="username"
              inputMode="email"
              required
              autoFocus
              className="field"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div>
            <label className="label" htmlFor="login-password">
              Heslo
            </label>
            <input
              id="login-password"
              type="password"
              autoComplete="current-password"
              required
              className="field"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
          {error && (
            <p role="alert" className="rounded-lg bg-danger-soft px-3 py-2 text-sm font-medium text-danger">
              {error}
            </p>
          )}
          <button type="submit" className="btn btn-primary w-full" disabled={busy}>
            {busy ? <LoaderCircle size={16} className="animate-spin" aria-hidden /> : <LockKeyhole size={16} aria-hidden />}
            Prihlásiť sa
          </button>
        </form>
        <p className="mt-4 text-center text-xs text-muted">Registrácia nových účtov je vypnutá.</p>
      </div>
    </div>
  )
}
