import { Download, LogOut, MonitorSmartphone, Trash2 } from 'lucide-react'
import { useState, type FormEvent, type ReactNode } from 'react'
import { useConfirm } from '../components/confirm'
import { PageHeader } from '../components/ui'
import { todayStr } from '../lib/dates'
import { isStandalone, useInstallPrompt } from '../lib/install'
import { useAccount } from '../state/account'
import { useProfile } from '../state/profile'
import { useStore } from '../state/StoreContext'
import { useToast } from '../state/toast'

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="card p-5">
      <h2 className="mb-3 text-base font-bold">{title}</h2>
      {children}
    </section>
  )
}

function PasswordForm() {
  const account = useAccount()
  const toast = useToast()
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  if (!account) return null

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError(null)
    const message = await account.changePassword(password)
    setBusy(false)
    if (message) {
      setError(message)
      return
    }
    setPassword('')
    toast('Heslo bolo zmenené.')
  }

  return (
    <form onSubmit={submit} className="mt-4 border-t border-line pt-4">
      <label className="label" htmlFor="new-password">
        Nové heslo
      </label>
      <div className="flex flex-wrap gap-2">
        <input
          id="new-password"
          type="password"
          autoComplete="new-password"
          minLength={10}
          required
          className="field max-w-xs"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <button type="submit" className="btn" disabled={busy || password.length < 10}>
          Zmeniť heslo
        </button>
      </div>
      <p className="mt-1.5 text-xs text-muted">Aspoň 10 znakov. Ideálne dlhé heslo zo správcu hesiel.</p>
      {error && <p className="mt-2 text-sm font-medium text-danger">{error}</p>}
    </form>
  )
}

function NameForm() {
  const profile = useProfile()
  const toast = useToast()
  const [name, setName] = useState(profile.name)
  const [busy, setBusy] = useState(false)
  const changed = name.trim() !== profile.name

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    const message = await profile.setName(name.trim())
    setBusy(false)
    toast(message ?? 'Oslovenie bolo uložené.', message ? 'error' : undefined)
  }

  return (
    <form onSubmit={submit}>
      <label className="label" htmlFor="display-name">
        Ako vás má aplikácia oslovovať
      </label>
      <div className="flex flex-wrap gap-2">
        <input
          id="display-name"
          className="field max-w-xs"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="napr. Ľubo"
          maxLength={40}
          autoComplete="given-name"
        />
        <button type="submit" className="btn" disabled={busy || !changed}>
          Uložiť
        </button>
      </div>
      <p className="mt-1.5 text-xs text-muted">Zobrazí sa v pozdrave na prehľade, napríklad „Dobré ráno, Ľubo“.</p>
    </form>
  )
}

export function Settings() {
  const { store, data } = useStore()
  const account = useAccount()
  const confirm = useConfirm()
  const toast = useToast()
  const { available, install } = useInstallPrompt()
  const cloud = store.backend.mode === 'cloud'
  const hasData = data.companies.length > 0 || data.goals.length > 0

  const exportData = () => {
    const blob = new Blob([store.exportJson()], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `agenda-zaloha-${todayStr()}.json`
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 10_000)
  }

  const loadSample = async () => {
    if (hasData) {
      const ok = await confirm({
        title: 'Načítať ukážkové dáta?',
        message:
          'K vašim údajom pribudnú tri ukážkové firmy s projektmi a úlohami a tri ukážkové ciele. Vaše existujúce údaje zostanú.',
        confirmLabel: 'Načítať',
      })
      if (!ok) return
    }
    await store.loadSampleData()
    toast('Ukážkové dáta boli pridané.')
  }

  const clearAll = async () => {
    const ok = await confirm({
      title: 'Vymazať všetky údaje?',
      message:
        'Natrvalo sa zmažú všetky firmy, projekty, úlohy, podúlohy a prílohy aj všetky ciele s krokmi a fotkami. Tento krok sa nedá vrátiť.',
      confirmLabel: 'Vymazať všetko',
      danger: true,
    })
    if (!ok) return
    await store.clearAll()
    toast('Všetky údaje boli vymazané.')
  }

  return (
    <>
      <PageHeader title="Nastavenia" />
      <div className="max-w-2xl space-y-4">
        <Section title="Osobné">
          <NameForm />
        </Section>

        <Section title={cloud ? 'Účet' : 'Ukážkový režim'}>
          {account ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm">
                  Prihlásený ako <span className="font-semibold">{account.email}</span>
                  <span className="block text-muted">Údaje sa synchronizujú medzi všetkými vašimi zariadeniami.</span>
                </p>
                <button type="button" className="btn" onClick={() => void account.signOut()}>
                  <LogOut size={16} aria-hidden />
                  Odhlásiť sa
                </button>
              </div>
              <PasswordForm />
            </>
          ) : (
            <p className="text-sm text-muted">
              Aplikácia teraz beží bez servera: všetko, čo zadáte, zostáva iba v tomto prehliadači a nesynchronizuje sa.
              Po prepojení so Supabase (pozri README) sa zapne prihlasovanie a synchronizácia medzi počítačom a
              telefónom.
            </p>
          )}
        </Section>

        <Section title="Inštalácia do zariadenia">
          {isStandalone() ? (
            <p className="text-sm text-muted">Aplikácia je nainštalovaná a beží vo vlastnom okne.</p>
          ) : (
            <>
              {available && (
                <button type="button" className="btn btn-primary mb-3" onClick={() => void install()}>
                  <MonitorSmartphone size={16} aria-hidden />
                  Nainštalovať aplikáciu
                </button>
              )}
              <ul className="list-disc space-y-1 pl-5 text-sm text-muted">
                <li>
                  <span className="font-semibold text-ink">Počítač (Chrome, Edge):</span> ikona inštalácie na konci
                  riadka s adresou.
                </li>
                <li>
                  <span className="font-semibold text-ink">Android:</span> ponuka prehliadača → Pridať na plochu /
                  Inštalovať aplikáciu.
                </li>
                <li>
                  <span className="font-semibold text-ink">iPhone, iPad (Safari):</span> Zdieľať → Pridať na plochu.
                </li>
              </ul>
            </>
          )}
        </Section>

        <Section title="Údaje">
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn" onClick={exportData} disabled={!hasData}>
              <Download size={16} aria-hidden />
              Exportovať zálohu (JSON)
            </button>
            <button type="button" className="btn" onClick={() => void loadSample()}>
              Načítať ukážkové dáta
            </button>
            <button type="button" className="btn text-danger" onClick={() => void clearAll()} disabled={!hasData}>
              <Trash2 size={16} aria-hidden />
              Vymazať všetky údaje
            </button>
          </div>
          <p className="mt-3 text-xs text-muted">
            Záloha obsahuje firmy, projekty, úlohy, podúlohy a ciele s krokmi; súbory príloh a fotky nie.
          </p>
        </Section>

        <Section title="Ako sa počíta percento dokončenia">
          <ul className="list-disc space-y-1 pl-5 text-sm text-muted">
            <li>Úloha: podiel hotových podúloh. Dokončená úloha má vždy 100 %.</li>
            <li>Úloha bez podúloh má 0 %, kým ju neoznačíte ako dokončenú.</li>
            <li>Keď odškrtnete poslednú podúlohu, úloha sa sama označí ako dokončená.</li>
            <li>Projekt: priemer percent všetkých jeho úloh.</li>
            <li>Cieľ: podiel hotových krokov. Po odškrtnutí posledného kroku sa cieľ označí ako splnený.</li>
          </ul>
        </Section>
      </div>
    </>
  )
}
