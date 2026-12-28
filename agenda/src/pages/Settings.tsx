import { Download, ImagePlus, LogOut, MonitorSmartphone, Trash2, X } from 'lucide-react'
import { useRef, useState, type FormEvent, type ReactNode } from 'react'
import { Segmented, Switch } from '../components/apple'
import { useConfirm } from '../components/confirm'
import { useStoredImage } from '../components/goals'
import { PageHeader } from '../components/ui'
import { todayStr } from '../lib/dates'
import { countLabel } from '../lib/text'
import type { BackdropImage } from '../lib/types'
import { isStandalone, useInstallPrompt } from '../lib/install'
import { useAccount } from '../state/account'
import { useProfile, type BackdropIntensity } from '../state/profile'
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

function BackdropThumb({ image }: { image: BackdropImage }) {
  const { store } = useStore()
  const url = useStoredImage(image.storage_path)
  return (
    <li className="group relative aspect-square overflow-hidden rounded-xl bg-sunken">
      {url && <img src={url} alt="" loading="lazy" className="size-full object-cover" />}
      <button
        type="button"
        aria-label={`Odstrániť fotku ${image.file_name} z koláže`}
        onClick={() => store.deleteBackdropImages([image.id])}
        className="absolute right-1 top-1 flex size-7 items-center justify-center rounded-full bg-black/60 text-white backdrop-blur transition-opacity [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100 [@media(hover:hover)]:focus-visible:opacity-100"
      >
        <X size={15} aria-hidden />
      </button>
    </li>
  )
}

/** Koláž vlastných fotiek za celou aplikáciou: zapnutie, výraznosť a správa fotiek. */
function BackdropSettings() {
  const { store, data } = useStore()
  const { backdrop, setBackdrop } = useProfile()
  const confirm = useConfirm()
  const toast = useToast()
  const input = useRef<HTMLInputElement>(null)
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null)
  const images = data.backdrop_images

  const change = async (next: typeof backdrop) => {
    const message = await setBackdrop(next)
    if (message) toast(message, 'error')
  }

  const upload = async (files: File[]) => {
    for (let i = 0; i < files.length; i++) {
      setProgress({ done: i, total: files.length })
      await store.addBackdropImage(files[i])
    }
    setProgress(null)
  }

  const removeAll = async () => {
    const ok = await confirm({
      title: 'Odstrániť všetky fotky koláže?',
      message: `Z pozadia sa natrvalo odstráni ${countLabel(images.length, 'fotka', 'fotky', 'fotiek')}. Fotky pri cieľoch zostanú.`,
      confirmLabel: 'Odstrániť',
      danger: true,
    })
    if (ok) store.deleteBackdropImages(images.map((i) => i.id))
  }

  return (
    <>
      <div className="flex items-center justify-between gap-4">
        <p className="text-sm">
          <span className="font-semibold">Koláž fotiek v pozadí</span>
          <span className="block text-muted">
            Vaše fotky sa za obsahom pomaly striedajú. Vidíte ich len vy – sú uložené pri vašom účte.
          </span>
        </p>
        <Switch
          label="Koláž fotiek v pozadí"
          checked={backdrop.enabled}
          onChange={(enabled) => void change({ ...backdrop, enabled })}
        />
      </div>

      <div className="mt-4">
        <span className="label">Výraznosť</span>
        <Segmented<BackdropIntensity>
          label="Výraznosť koláže"
          className="w-full sm:w-auto"
          value={backdrop.intensity}
          onChange={(intensity) => void change({ ...backdrop, intensity })}
          options={[
            { value: 'soft', label: 'Jemná' },
            { value: 'medium', label: 'Stredná' },
            { value: 'strong', label: 'Výrazná' },
          ]}
        />
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <input
          ref={input}
          type="file"
          accept="image/*"
          multiple
          hidden
          aria-label="Pridať fotky do koláže"
          onChange={(e) => {
            const files = [...(e.target.files ?? [])]
            e.target.value = ''
            if (files.length > 0) void upload(files)
          }}
        />
        <button type="button" className="btn btn-primary" onClick={() => input.current?.click()} disabled={progress !== null}>
          <ImagePlus size={16} aria-hidden />
          {progress ? `Nahrávam ${progress.done + 1} z ${progress.total}…` : 'Pridať fotky'}
        </button>
        {images.length > 0 && (
          <button type="button" className="btn text-danger" onClick={() => void removeAll()} disabled={progress !== null}>
            Odstrániť všetky
          </button>
        )}
        <span className="text-sm text-muted">{countLabel(images.length, 'fotka', 'fotky', 'fotiek')}</span>
      </div>

      {images.length > 0 && (
        <ul className="mt-3 grid grid-cols-4 gap-2 sm:grid-cols-6">
          {images.map((image) => (
            <BackdropThumb key={image.id} image={image} />
          ))}
        </ul>
      )}
    </>
  )
}

export function Settings() {
  const { store, data } = useStore()
  const account = useAccount()
  const confirm = useConfirm()
  const toast = useToast()
  const { available, install } = useInstallPrompt()
  const cloud = store.backend.mode === 'cloud'
  const hasData =
    data.companies.length > 0 || data.goals.length > 0 || data.thanks.length > 0 || data.debts.length > 0 || data.loans.length > 0 || data.assets.length > 0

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
          'K vašim údajom pribudnú ukážkové firmy s projektmi a úlohami, ciele, poďakovania, dlžníci, úvery a majetok (všetko vymyslené). Vaše existujúce údaje zostanú.',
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
        'Natrvalo sa zmažú všetky firmy, projekty, úlohy, podúlohy a prílohy, všetky ciele s krokmi a fotkami aj poďakovania, dlžníci, úvery a majetok. Koláž na pozadí zostane. Tento krok sa nedá vrátiť.',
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

        <Section title="Pozadie">
          <BackdropSettings />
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
            Záloha obsahuje firmy, projekty, úlohy, podúlohy, ciele s krokmi, poďakovania, dlžníkov, úvery a majetok; súbory príloh a fotky nie.
          </p>
        </Section>

        <Section title="Ako sa počíta percento dokončenia">
          <ul className="list-disc space-y-1 pl-5 text-sm text-muted">
            <li>Úloha: podiel hotových podúloh. Dokončená úloha má vždy 100 %.</li>
            <li>Úloha bez podúloh má 0 %, kým ju neoznačíte ako dokončenú.</li>
            <li>Keď odškrtnete poslednú podúlohu, úloha sa sama označí ako dokončená.</li>
            <li>Projekt: priemer percent všetkých jeho úloh.</li>
            <li>Cieľ: podiel hotových krokov. Po odškrtnutí posledného kroku sa cieľ označí ako splnený.</li>
            <li>Úver: podiel zaplatených splátok zo súčtu celého kalendára. Zostatok je súčet nezaplatených splátok.</li>
            <li>
              Dlžník: istina + úrok z omeškania (istina × ročná sadzba × dni po splatnosti / 365) + vedľajšie náklady.
            </li>
          </ul>
        </Section>
      </div>
    </>
  )
}
