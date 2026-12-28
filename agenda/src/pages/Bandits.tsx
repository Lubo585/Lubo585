import { Building2, Check, Plus, Skull, Trash2, UserRound } from 'lucide-react'
import { useMemo, useState, type CSSProperties, type FormEvent } from 'react'
import { LargeTitle, MoneyCount, Segmented } from '../components/apple'
import { useConfirm } from '../components/confirm'
import { Dialog } from '../components/Dialog'
import { diffDays, formatDate } from '../lib/dates'
import { debtSummary, sumDebts, type DebtSummary } from '../lib/debts'
import { amountInput, formatMoney, parseAmount } from '../lib/money'
import { newId, plural } from '../lib/text'
import type { Debt, DebtCost, DebtorKind } from '../lib/types'
import { useStore } from '../state/StoreContext'

type Tab = 'open' | 'paid' | 'all'

interface DraftCost {
  id: string
  title: string
  amount: number
  incurred_on: string | null
}

/** Stav splatnosti slovom: „po splatnosti 12 dní“, „splatné o 3 dni“… */
function dueText(debt: Debt, summary: DebtSummary, today: string): { text: string; tone: string } {
  if (debt.paid_on) return { text: `Uhradené ${formatDate(debt.paid_on)}`, tone: 'text-ok' }
  if (!debt.due_date) return { text: 'Bez splatnosti', tone: 'text-muted' }
  if (summary.daysLate > 0) {
    return {
      text: `Po splatnosti ${summary.daysLate} ${plural(summary.daysLate, 'deň', 'dni', 'dní')}`,
      tone: 'text-danger',
    }
  }
  const left = diffDays(debt.due_date, today)
  if (left === 0) return { text: 'Splatné dnes', tone: 'text-warn' }
  return { text: `Splatné o ${left} ${plural(left, 'deň', 'dni', 'dní')}`, tone: 'text-muted' }
}

function DebtDialog({ debt, onClose }: { debt?: Debt; onClose: () => void }) {
  const { store, data, today } = useStore()
  const confirm = useConfirm()
  const [debtor, setDebtor] = useState(debt?.debtor ?? '')
  const [kind, setKind] = useState<DebtorKind>(debt?.kind ?? 'person')
  const [reason, setReason] = useState(debt?.reason ?? '')
  const [amount, setAmount] = useState(debt ? amountInput(debt.amount) : '')
  const [due, setDue] = useState(debt?.due_date ?? '')
  const [rate, setRate] = useState(debt ? amountInput(debt.interest_rate) : '')
  const [note, setNote] = useState(debt?.note ?? '')
  const [paid, setPaid] = useState(debt?.paid_on ?? '')
  // Náklady sa upravujú v okne a uložia sa až spolu s ostatnými zmenami.
  const [costs, setCosts] = useState<DraftCost[]>(() =>
    debt ? data.debt_costs.filter((c) => c.debt_id === debt.id).map(({ id, title, amount: a, incurred_on }) => ({ id, title, amount: a, incurred_on })) : [],
  )
  const [costTitle, setCostTitle] = useState('')
  const [costAmount, setCostAmount] = useState('')
  const [costDate, setCostDate] = useState(today)

  const amountValue = parseAmount(amount)
  const rateValue = rate.trim() === '' ? 0 : parseAmount(rate)
  const valid = debtor.trim() !== '' && amountValue !== null && rateValue !== null

  const preview = debtSummary(
    {
      id: '',
      debtor,
      kind,
      reason,
      amount: amountValue ?? 0,
      due_date: due || null,
      interest_rate: rateValue ?? 0,
      note,
      paid_on: paid || null,
      created_at: '',
      updated_at: '',
    },
    costs.map((c) => ({ ...c, debt_id: '', created_at: '' })),
    today,
  )

  const newCostAmount = parseAmount(costAmount)
  const addCost = () => {
    if (!costTitle.trim() || newCostAmount === null) return
    setCosts([...costs, { id: newId(), title: costTitle.trim(), amount: newCostAmount, incurred_on: costDate || null }])
    setCostTitle('')
    setCostAmount('')
  }

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!valid) return
    const values = {
      debtor: debtor.trim(),
      kind,
      reason: reason.trim(),
      amount: amountValue,
      due_date: due || null,
      interest_rate: rateValue,
      note: note.trim(),
    }
    let id: string
    let before: DebtCost[] = []
    if (debt) {
      id = debt.id
      store.updateDebt(id, { ...values, paid_on: paid || null })
      before = data.debt_costs.filter((c) => c.debt_id === id)
    } else {
      id = store.addDebt(values).id
      if (paid) store.updateDebt(id, { paid_on: paid })
    }
    const kept = new Set(costs.map((c) => c.id))
    for (const old of before) if (!kept.has(old.id)) store.deleteDebtCost(old.id)
    const known = new Set(before.map((c) => c.id))
    for (const c of costs) {
      if (!known.has(c.id)) store.addDebtCost(id, { title: c.title, amount: c.amount, incurred_on: c.incurred_on })
    }
    onClose()
  }

  const remove = async () => {
    if (!debt) return
    const ok = await confirm({
      title: 'Zmazať dlžníka?',
      message: `Záznam „${debt.debtor}“ sa natrvalo zmaže aj s vedľajšími nákladmi.`,
      confirmLabel: 'Zmazať',
      danger: true,
    })
    if (!ok) return
    store.deleteDebt(debt.id)
    onClose()
  }

  return (
    <Dialog
      open
      onClose={onClose}
      title={debt ? 'Dlžník' : 'Nový dlžník'}
      footer={
        <>
          {debt && (
            <button type="button" className="btn btn-ghost text-danger" onClick={remove}>
              Zmazať
            </button>
          )}
          <button type="button" className="btn ml-auto" onClick={onClose}>
            Zrušiť
          </button>
          <button type="submit" form="debt-form" className="btn btn-primary" disabled={!valid}>
            Uložiť
          </button>
        </>
      }
    >
      <form id="debt-form" onSubmit={submit} className="space-y-4">
        <Segmented
          label="Typ dlžníka"
          className="w-full"
          value={kind}
          onChange={setKind}
          options={[
            { value: 'person', label: 'Človek' },
            { value: 'company', label: 'Firma' },
          ]}
        />
        <div>
          <label className="label" htmlFor="debt-debtor">
            Kto mi dlhuje
          </label>
          <input
            id="debt-debtor"
            className="field"
            value={debtor}
            onChange={(e) => setDebtor(e.target.value)}
            maxLength={200}
            placeholder={kind === 'company' ? 'Názov firmy' : 'Meno a priezvisko'}
            autoFocus={!debt}
            required
          />
        </div>
        <div>
          <label className="label" htmlFor="debt-reason">
            Za čo
          </label>
          <input
            id="debt-reason"
            className="field"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            maxLength={2000}
            placeholder="napr. neuhradená faktúra, pôžička"
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label" htmlFor="debt-amount">
              Suma (€)
            </label>
            <input
              id="debt-amount"
              className="field tabular-nums"
              inputMode="decimal"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0,00"
              aria-invalid={amount !== '' && amountValue === null}
              required
            />
          </div>
          <div>
            <label className="label" htmlFor="debt-due">
              Splatnosť
            </label>
            <input id="debt-due" type="date" className="field" value={due} onChange={(e) => setDue(e.target.value)} />
          </div>
        </div>
        <div>
          <label className="label" htmlFor="debt-rate">
            Úrok z omeškania (% ročne)
          </label>
          <input
            id="debt-rate"
            className="field tabular-nums"
            inputMode="decimal"
            value={rate}
            onChange={(e) => setRate(e.target.value)}
            placeholder="0"
            aria-invalid={rateValue === null}
          />
          <p className="mt-1.5 text-xs text-muted">
            Zákonná alebo zmluvná ročná sadzba. Počíta sa jednoduchý úrok odo dňa po splatnosti do úhrady; výpočet je
            orientačný.
          </p>
        </div>

        <div>
          <span className="label">Vedľajšie náklady</span>
          {costs.length > 0 && (
            <ul className="mb-2 divide-y divide-line rounded-xl border border-line">
              {costs.map((c) => (
                <li key={c.id} className="row-in flex items-center gap-2 py-1.5 pl-3 pr-1">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium">{c.title}</span>
                    {c.incurred_on && <span className="block text-xs text-muted">{formatDate(c.incurred_on)}</span>}
                  </span>
                  <span className="text-sm font-semibold tabular-nums">{formatMoney(c.amount)}</span>
                  <button
                    type="button"
                    className="btn btn-ghost btn-icon text-muted"
                    aria-label={`Odstrániť náklad ${c.title}`}
                    onClick={() => setCosts(costs.filter((x) => x.id !== c.id))}
                  >
                    <Trash2 size={16} aria-hidden />
                  </button>
                </li>
              ))}
            </ul>
          )}
          <div className="grid grid-cols-[minmax(0,1fr)_6.5rem] gap-2">
            <input
              className="field"
              value={costTitle}
              onChange={(e) => setCostTitle(e.target.value)}
              maxLength={300}
              placeholder="napr. súdny poplatok"
              aria-label="Názov nákladu"
            />
            <input
              className="field tabular-nums"
              inputMode="decimal"
              value={costAmount}
              onChange={(e) => setCostAmount(e.target.value)}
              placeholder="€"
              aria-label="Suma nákladu v eurách"
            />
            <input
              type="date"
              className="field"
              value={costDate}
              onChange={(e) => setCostDate(e.target.value)}
              aria-label="Dátum nákladu"
            />
            <button type="button" className="btn" onClick={addCost} disabled={!costTitle.trim() || newCostAmount === null}>
              <Plus size={16} aria-hidden />
              Pridať
            </button>
          </div>
        </div>

        <dl className="space-y-1.5 rounded-2xl bg-sunken/70 p-3.5 text-sm">
          <div className="flex justify-between gap-3">
            <dt className="text-muted">Istina</dt>
            <dd className="font-medium tabular-nums">{formatMoney(preview.principal)}</dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-muted">
              Úroky z omeškania
              {preview.daysLate > 0 && ` (${preview.daysLate} ${plural(preview.daysLate, 'deň', 'dni', 'dní')})`}
            </dt>
            <dd className="font-medium tabular-nums">{formatMoney(preview.interest)}</dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-muted">Vedľajšie náklady</dt>
            <dd className="font-medium tabular-nums">{formatMoney(preview.costs)}</dd>
          </div>
          <div className="flex justify-between gap-3 border-t border-line pt-2 text-base">
            <dt className="font-bold">Spolu</dt>
            <dd className="font-extrabold tabular-nums">{formatMoney(preview.total)}</dd>
          </div>
        </dl>

        <div>
          <label className="label" htmlFor="debt-paid">
            Uhradené dňa
          </label>
          <div className="flex gap-2">
            <input id="debt-paid" type="date" className="field" value={paid} max={today} onChange={(e) => setPaid(e.target.value)} />
            {paid ? (
              <button type="button" className="btn" onClick={() => setPaid('')}>
                Zrušiť
              </button>
            ) : (
              <button type="button" className="btn" onClick={() => setPaid(today)}>
                Dnes
              </button>
            )}
          </div>
          <p className="mt-1.5 text-xs text-muted">Prázdne pole znamená, že dlh stále trvá.</p>
        </div>

        <div>
          <label className="label" htmlFor="debt-note">
            Poznámka
          </label>
          <textarea
            id="debt-note"
            className="field min-h-16"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            maxLength={4000}
            placeholder="Dohody, upomienky, čísla faktúr…"
          />
        </div>
      </form>
    </Dialog>
  )
}

function DebtRow({ debt, summary, order, onOpen }: { debt: Debt; summary: DebtSummary; order: number; onOpen: () => void }) {
  const { today } = useStore()
  const due = dueText(debt, summary, today)
  const Icon = debt.kind === 'company' ? Building2 : UserRound
  const extra = summary.interest + summary.costs
  return (
    <li className="row-in" style={{ '--i': order } as CSSProperties}>
      <button type="button" className="inset-row" onClick={onOpen}>
        <span
          className={`flex size-11 flex-none items-center justify-center rounded-[0.85rem] ${
            summary.paid ? 'bg-ok-soft text-ok' : summary.daysLate > 0 ? 'bg-danger-soft text-danger' : 'bg-sunken text-muted'
          }`}
        >
          {summary.paid ? <Check size={21} strokeWidth={2.6} aria-hidden /> : <Icon size={21} aria-hidden />}
        </span>
        <span className="min-w-0 flex-1">
          <span className="line-clamp-2 font-semibold leading-snug">{debt.debtor}</span>
          {debt.reason && <span className="block truncate text-sm text-muted">{debt.reason}</span>}
          <span className={`mt-0.5 block text-xs font-semibold ${due.tone}`}>{due.text}</span>
        </span>
        <span className="flex-none text-right">
          <span className={`block font-extrabold tabular-nums ${summary.paid ? 'text-muted line-through' : ''}`}>
            {formatMoney(summary.total)}
          </span>
          {extra > 0 && (
            <span className="block text-xs text-muted tabular-nums" title="Úroky z omeškania a vedľajšie náklady">
              <span className="hidden sm:inline">z toho navyše </span>
              <span className="sm:hidden">+ </span>
              {formatMoney(extra)}
            </span>
          )}
        </span>
      </button>
    </li>
  )
}

export function Bandits() {
  const { data, today } = useStore()
  const [tab, setTab] = useState<Tab>('open')
  const [dialog, setDialog] = useState<{ debt?: Debt } | null>(null)

  const rows = useMemo(() => {
    const costs = new Map<string, DebtCost[]>()
    for (const c of data.debt_costs) {
      const list = costs.get(c.debt_id)
      if (list) list.push(c)
      else costs.set(c.debt_id, [c])
    }
    return data.debts.map((debt) => ({ debt, summary: debtSummary(debt, costs.get(debt.id) ?? [], today) }))
  }, [data.debts, data.debt_costs, today])

  const open = useMemo(() => rows.filter((r) => !r.summary.paid).sort((a, b) => b.summary.total - a.summary.total), [rows])
  const paid = useMemo(
    () => rows.filter((r) => r.summary.paid).sort((a, b) => b.debt.paid_on!.localeCompare(a.debt.paid_on!)),
    [rows],
  )
  const totals = useMemo(() => sumDebts(open.map((r) => r.summary)), [open])
  const late = open.filter((r) => r.summary.daysLate > 0).length
  const list = tab === 'open' ? open : tab === 'paid' ? paid : [...open, ...paid]

  return (
    <>
      <LargeTitle
        title="Banditi"
        subtitle="Ľudia a firmy, ktorí mi dlhujú peniaze."
        action={
          <button type="button" className="btn btn-primary pressable rounded-full" onClick={() => setDialog({})}>
            <Plus size={18} aria-hidden />
            Pridať
          </button>
        }
      />

      <div className="hero-card rise mb-5" style={{ '--h1': '#3a3a3c', '--h2': '#0b0b0c', '--i': 1 } as CSSProperties}>
        <div className="flex items-center gap-2 text-sm font-semibold text-white/75">
          <Skull size={16} aria-hidden />
          Spolu mi dlhujú
        </div>
        <MoneyCount value={totals.total} className="mt-2 block text-[2.6rem] font-extrabold leading-none tracking-tight sm:text-5xl" />
        <p className="mt-2 text-sm text-white/75">
          {totals.count} {plural(totals.count, 'dlžník', 'dlžníci', 'dlžníkov')}
          {late > 0 && <span className="font-semibold text-[#ff6961]"> · {late} po splatnosti</span>}
        </p>
        <dl className="mt-4 grid grid-cols-3 gap-3 border-t border-white/15 pt-3.5 text-sm">
          <div>
            <dt className="text-xs text-white/60">Istina</dt>
            <dd className="mt-0.5 font-bold tabular-nums">{formatMoney(totals.principal)}</dd>
          </div>
          <div>
            <dt className="text-xs text-white/60">Úroky z omeškania</dt>
            <dd className="mt-0.5 font-bold tabular-nums text-[#ffd60a]">{formatMoney(totals.interest)}</dd>
          </div>
          <div>
            <dt className="text-xs text-white/60">Vedľajšie náklady</dt>
            <dd className="mt-0.5 font-bold tabular-nums">{formatMoney(totals.costs)}</dd>
          </div>
        </dl>
      </div>

      <Segmented
        label="Zobraziť"
        className="rise mb-4 w-full sm:w-auto"
        value={tab}
        onChange={setTab}
        options={[
          { value: 'open', label: `Dlhujú (${open.length})` },
          { value: 'paid', label: `Uhradené (${paid.length})` },
          { value: 'all', label: 'Všetci' },
        ]}
      />

      {list.length > 0 ? (
        <ul key={tab} className="card inset-group">
          {list.map((row, i) => (
            <DebtRow key={row.debt.id} debt={row.debt} summary={row.summary} order={i} onOpen={() => setDialog({ debt: row.debt })} />
          ))}
        </ul>
      ) : (
        <div className="card inset-group row-in px-6 py-10 text-center">
          <p className="font-semibold">{tab === 'paid' ? 'Zatiaľ nikto nezaplatil' : 'Nikto vám nič nedlhuje'}</p>
          <p className="mx-auto mt-1 max-w-sm text-sm text-muted">
            Zapíšte si, kto vám dlhuje, koľko a za čo. Úroky z omeškania sa dopočítajú samy a pripočítate aj náklady,
            ktoré vám vznikli.
          </p>
          <button type="button" className="btn btn-primary pressable mt-4" onClick={() => setDialog({})}>
            Pridať dlžníka
          </button>
        </div>
      )}

      {dialog && <DebtDialog debt={dialog.debt} onClose={() => setDialog(null)} />}
    </>
  )
}
