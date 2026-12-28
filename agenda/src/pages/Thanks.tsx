import { CalendarDays, Check, Copy, HeartHandshake, Plus, Send, Share2, Sparkles } from 'lucide-react'
import { useMemo, useState, type CSSProperties, type FormEvent } from 'react'
import { Avatar, LargeTitle, Segmented } from '../components/apple'
import { useConfirm } from '../components/confirm'
import { Dialog } from '../components/Dialog'
import { CountUp } from '../components/motion'
import { formatDate } from '../lib/dates'
import { draftThanks } from '../lib/debts'
import { plural } from '../lib/text'
import type { Thanks } from '../lib/types'
import { useStore } from '../state/StoreContext'
import { useToast } from '../state/toast'

type Tab = 'pending' | 'sent' | 'all'

function ThanksDialog({ item, onClose }: { item?: Thanks; onClose: () => void }) {
  const { store, today } = useStore()
  const confirm = useConfirm()
  const toast = useToast()
  const [person, setPerson] = useState(item?.person ?? '')
  const [reason, setReason] = useState(item?.reason ?? '')
  const [happened, setHappened] = useState(item ? (item.happened_on ?? '') : today)
  const [message, setMessage] = useState(item?.message ?? '')
  const [sent, setSent] = useState(item?.sent_on ?? '')

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const name = person.trim()
    if (!name) return
    const values = {
      person: name,
      reason: reason.trim(),
      happened_on: happened || null,
      message: message.trim(),
      sent_on: sent || null,
    }
    if (item) store.updateThanks(item.id, values)
    else store.addThanks(values)
    onClose()
  }

  const remove = async () => {
    if (!item) return
    const ok = await confirm({
      title: 'Zmazať poďakovanie?',
      message: `Záznam pre „${item.person}“ sa natrvalo zmaže.`,
      confirmLabel: 'Zmazať',
      danger: true,
    })
    if (!ok) return
    store.deleteThanks(item.id)
    onClose()
  }

  /** Text na odoslanie; ak ešte nie je napísaný, navrhne sa a vloží do poľa. */
  const text = () => {
    const ready = message.trim() || draftThanks(person, reason)
    if (!message.trim()) setMessage(ready)
    return ready
  }

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text())
      toast('Text je skopírovaný.')
    } catch {
      toast('Text sa nepodarilo skopírovať.', 'error')
    }
  }

  const share = async () => {
    try {
      await navigator.share({ text: text() })
      setSent(today)
    } catch {
      // Zrušené zdieľanie nie je chyba.
    }
  }

  const canShare = typeof navigator.share === 'function'

  return (
    <Dialog
      open
      onClose={onClose}
      title={item ? 'Poďakovanie' : 'Nové poďakovanie'}
      footer={
        <>
          {item && (
            <button type="button" className="btn btn-ghost text-danger" onClick={remove}>
              Zmazať
            </button>
          )}
          <button type="button" className="btn ml-auto" onClick={onClose}>
            Zrušiť
          </button>
          <button type="submit" form="thanks-form" className="btn btn-primary" disabled={!person.trim()}>
            Uložiť
          </button>
        </>
      }
    >
      <form id="thanks-form" onSubmit={submit} className="space-y-4">
        <div>
          <label className="label" htmlFor="thanks-person">
            Komu chcem poďakovať
          </label>
          <input
            id="thanks-person"
            className="field"
            value={person}
            onChange={(e) => setPerson(e.target.value)}
            maxLength={200}
            placeholder="Meno a priezvisko"
            autoFocus={!item}
            required
          />
        </div>
        <div>
          <label className="label" htmlFor="thanks-reason">
            Za čo
          </label>
          <textarea
            id="thanks-reason"
            className="field min-h-20"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            maxLength={2000}
            placeholder="Čo pre mňa urobil alebo urobila"
          />
        </div>
        <div>
          <label className="label" htmlFor="thanks-happened">
            Kedy sa to stalo
          </label>
          <input
            id="thanks-happened"
            type="date"
            className="field"
            value={happened}
            max={today}
            onChange={(e) => setHappened(e.target.value)}
          />
        </div>

        <div className="rounded-2xl bg-sunken/70 p-3.5">
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <label className="label mb-0" htmlFor="thanks-message">
              Text poďakovania
            </label>
            <button
              type="button"
              className="flex items-center gap-1 text-xs font-semibold text-accent"
              onClick={() => setMessage(draftThanks(person, reason))}
            >
              <Sparkles size={13} aria-hidden />
              Navrhnúť text
            </button>
          </div>
          <textarea
            id="thanks-message"
            className="field min-h-28"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            maxLength={4000}
            placeholder="Napíšte pár viet alebo si nechajte text navrhnúť."
          />
          <div className="mt-2.5 flex flex-wrap gap-2">
            {canShare && (
              <button type="button" className="btn btn-primary pressable" onClick={() => void share()}>
                <Share2 size={16} aria-hidden />
                Poslať
              </button>
            )}
            <button type="button" className="btn pressable" onClick={() => void copy()}>
              <Copy size={16} aria-hidden />
              Kopírovať
            </button>
          </div>
          {canShare && (
            <p className="mt-2 text-xs text-muted">„Poslať“ otvorí ponuku telefónu – správu pošlete cez WhatsApp, SMS alebo e-mail.</p>
          )}
        </div>

        <div>
          <label className="label" htmlFor="thanks-sent">
            Poďakovanie poslané dňa
          </label>
          <div className="flex gap-2">
            <input
              id="thanks-sent"
              type="date"
              className="field"
              value={sent}
              max={today}
              onChange={(e) => setSent(e.target.value)}
            />
            {sent ? (
              <button type="button" className="btn" onClick={() => setSent('')}>
                Zrušiť
              </button>
            ) : (
              <button type="button" className="btn" onClick={() => setSent(today)}>
                Dnes
              </button>
            )}
          </div>
          <p className="mt-1.5 text-xs text-muted">Prázdne pole znamená, že poďakovanie ešte čaká.</p>
        </div>
      </form>
    </Dialog>
  )
}

function ThanksRow({ item, order, onOpen }: { item: Thanks; order: number; onOpen: () => void }) {
  const { store, today } = useStore()
  const done = item.sent_on !== null
  return (
    <li className="inset-row row-in" style={{ '--i': order } as CSSProperties}>
      <button type="button" className="flex min-w-0 flex-1 items-center gap-3.5 text-left" onClick={onOpen}>
        <Avatar name={item.person} className={done ? 'opacity-60 saturate-50' : ''} />
        <span className="min-w-0 flex-1">
          <span className="block truncate font-semibold">{item.person}</span>
          {item.reason && <span className="line-clamp-2 text-sm text-muted">{item.reason}</span>}
          <span className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
            {item.happened_on && (
              <span className="inline-flex items-center gap-1">
                <CalendarDays size={12} aria-hidden />
                {formatDate(item.happened_on)}
              </span>
            )}
            {done && (
              <span className="chip bg-ok-soft text-ok">
                <Check size={12} aria-hidden />
                Poslané {formatDate(item.sent_on!)}
              </span>
            )}
          </span>
        </span>
      </button>
      <button
        type="button"
        aria-pressed={done}
        aria-label={done ? `Vrátiť medzi čakajúce: ${item.person}` : `Označiť ako poslané: ${item.person}`}
        title={done ? 'Vrátiť medzi čakajúce' : 'Označiť ako poslané'}
        onClick={() => store.updateThanks(item.id, { sent_on: done ? null : today })}
        className={`pressable flex size-10 flex-none items-center justify-center rounded-full transition-colors ${
          done ? 'bg-ok text-white' : 'bg-accent-soft text-accent'
        }`}
      >
        {done ? <Check key="done" size={19} strokeWidth={3} className="pop" aria-hidden /> : <Send size={17} aria-hidden />}
      </button>
    </li>
  )
}

export function ThanksPage() {
  const { data } = useStore()
  const [tab, setTab] = useState<Tab>('pending')
  const [dialog, setDialog] = useState<{ item?: Thanks } | null>(null)

  const pending = useMemo(
    () =>
      data.thanks
        .filter((t) => t.sent_on === null)
        .sort((a, b) => (b.happened_on ?? '').localeCompare(a.happened_on ?? '') || b.created_at.localeCompare(a.created_at)),
    [data.thanks],
  )
  const sent = useMemo(
    () => data.thanks.filter((t) => t.sent_on !== null).sort((a, b) => b.sent_on!.localeCompare(a.sent_on!)),
    [data.thanks],
  )
  const list = tab === 'pending' ? pending : tab === 'sent' ? sent : [...pending, ...sent]

  return (
    <>
      <LargeTitle
        title="Poďakovanie"
        subtitle="Ľudia, ktorým chcem poďakovať za ich dobrotu."
        action={
          <button type="button" className="btn btn-primary pressable rounded-full" onClick={() => setDialog({})}>
            <Plus size={18} aria-hidden />
            Pridať
          </button>
        }
      />

      <div
        className="hero-card rise mb-5"
        style={{ '--h1': '#ff8a5c', '--h2': '#d6336c', '--i': 1 } as CSSProperties}
      >
        <div className="flex items-center gap-2 text-sm font-semibold text-white/85">
          <HeartHandshake size={17} aria-hidden />
          Vďačnosť
        </div>
        <div className="mt-3 grid grid-cols-2 gap-4">
          <div>
            <CountUp value={pending.length} className="block text-5xl font-extrabold leading-none tracking-tight" />
            <span className="mt-1.5 block text-sm text-white/85">
              {plural(pending.length, 'človek čaká', 'ľudia čakajú', 'ľudí čaká')} na poďakovanie
            </span>
          </div>
          <div>
            <CountUp value={sent.length} className="block text-5xl font-extrabold leading-none tracking-tight" />
            <span className="mt-1.5 block text-sm text-white/85">
              {plural(sent.length, 'poďakovanie poslané', 'poďakovania poslané', 'poďakovaní poslaných')}
            </span>
          </div>
        </div>
      </div>

      <Segmented
        label="Zobraziť"
        className="rise mb-4 w-full sm:w-auto"
        value={tab}
        onChange={setTab}
        options={[
          { value: 'pending', label: `Čaká (${pending.length})` },
          { value: 'sent', label: `Poslané (${sent.length})` },
          { value: 'all', label: 'Všetky' },
        ]}
      />

      {list.length > 0 ? (
        <ul key={tab} className="card inset-group">
          {list.map((item, i) => (
            <ThanksRow key={item.id} item={item} order={i} onOpen={() => setDialog({ item })} />
          ))}
        </ul>
      ) : (
        <div className="card inset-group row-in px-6 py-10 text-center">
          <p className="font-semibold">{tab === 'sent' ? 'Zatiaľ ste nič neposlali' : 'Nikto nečaká na poďakovanie'}</p>
          <p className="mx-auto mt-1 max-w-sm text-sm text-muted">
            Zapíšte si, kto vám pomohol, za čo a kedy – a keď poďakovanie pošlete, jedným ťuknutím ho odškrtnite.
          </p>
          <button type="button" className="btn btn-primary pressable mt-4" onClick={() => setDialog({})}>
            Pridať prvé poďakovanie
          </button>
        </div>
      )}

      {dialog && <ThanksDialog item={dialog.item} onClose={() => setDialog(null)} />}
    </>
  )
}
