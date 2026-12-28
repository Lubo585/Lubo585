import { useState, type FormEvent } from 'react'
import { formatDate } from '../lib/dates'
import { addMonths, annuity, buildSchedule, loanCategories } from '../lib/loans'
import { amountInput, formatMoney, parseAmount } from '../lib/money'
import type { Loan, LoanDirection } from '../lib/types'
import { useStore } from '../state/StoreContext'
import { Segmented } from './apple'
import { useConfirm } from './confirm'
import { Dialog } from './Dialog'

/** Polia generátora kalendára: počet splátok, prvý termín a výška splátky. */
function ScheduleFields({
  count,
  setCount,
  first,
  setFirst,
  amount,
  setAmount,
  suggested,
}: {
  count: string
  setCount: (v: string) => void
  first: string
  setFirst: (v: string) => void
  amount: string
  setAmount: (v: string) => void
  suggested: number
}) {
  return (
    <>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="label" htmlFor="schedule-count">
            Počet splátok
          </label>
          <input
            id="schedule-count"
            className="field tabular-nums"
            inputMode="numeric"
            value={count}
            onChange={(e) => setCount(e.target.value.replace(/\D/g, '').slice(0, 3))}
            placeholder="napr. 36"
          />
        </div>
        <div>
          <label className="label" htmlFor="schedule-first">
            Prvá splátka
          </label>
          <input id="schedule-first" type="date" className="field" value={first} onChange={(e) => setFirst(e.target.value)} />
        </div>
      </div>
      <div>
        <label className="label" htmlFor="schedule-amount">
          Mesačná splátka (€)
        </label>
        <input
          id="schedule-amount"
          className="field tabular-nums"
          inputMode="decimal"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          placeholder={suggested > 0 ? amountInput(suggested) : '0,00'}
        />
        {suggested > 0 && amount.trim() === '' && (
          <p className="mt-1.5 text-xs text-muted">
            Ak pole necháte prázdne, použije sa vypočítaná splátka {formatMoney(suggested)} (z výšky úveru, úroku a počtu
            splátok).
          </p>
        )}
      </div>
    </>
  )
}

function useSchedule(principal: number, rate: number, today: string) {
  const [count, setCount] = useState('')
  const [first, setFirst] = useState(() => addMonths(today, 1))
  const [amount, setAmount] = useState('')
  const n = Number(count) || 0
  const suggested = annuity(principal, rate, n)
  const typed = amount.trim() === '' ? suggested : parseAmount(amount)
  const valid = n === 0 || (first !== '' && typed !== null && typed > 0)
  const rows = n > 0 && first && typed ? buildSchedule(first, n, typed) : []
  return { count, setCount, first, setFirst, amount, setAmount, suggested, valid, rows, n }
}

export function LoanDialog({ loan, onClose, onDeleted }: { loan?: Loan; onClose: () => void; onDeleted?: () => void }) {
  const { store, data, today } = useStore()
  const confirm = useConfirm()
  const [name, setName] = useState(loan?.name ?? '')
  const [category, setCategory] = useState(loan?.category ?? '')
  const categories = loanCategories(data.loans)
  const [counterparty, setCounterparty] = useState(loan?.counterparty ?? '')
  const [direction, setDirection] = useState<LoanDirection>(loan?.direction ?? 'owe')
  const [principal, setPrincipal] = useState(loan ? amountInput(loan.principal) : '')
  const [rate, setRate] = useState(loan ? amountInput(loan.interest_rate) : '')
  const [note, setNote] = useState(loan?.note ?? '')

  const principalValue = principal.trim() === '' ? 0 : parseAmount(principal)
  const rateValue = rate.trim() === '' ? 0 : parseAmount(rate)
  const schedule = useSchedule(principalValue ?? 0, rateValue ?? 0, today)
  const valid = name.trim() !== '' && principalValue !== null && rateValue !== null && (loan !== undefined || schedule.valid)

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!valid) return
    const values = {
      name: name.trim(),
      counterparty: counterparty.trim(),
      direction,
      category: category.trim(),
      principal: principalValue,
      interest_rate: rateValue,
      note: note.trim(),
    }
    if (loan) store.updateLoan(loan.id, values)
    else store.addLoan(values, schedule.rows)
    onClose()
  }

  const remove = async () => {
    if (!loan) return
    const ok = await confirm({
      title: 'Zmazať úver?',
      message: `Úver „${loan.name}“ sa natrvalo zmaže aj s celým splátkovým kalendárom.`,
      confirmLabel: 'Zmazať',
      danger: true,
    })
    if (!ok) return
    store.deleteLoan(loan.id)
    onClose()
    onDeleted?.()
  }

  return (
    <Dialog
      open
      onClose={onClose}
      title={loan ? 'Upraviť úver' : 'Nový úver'}
      footer={
        <>
          {loan && (
            <button type="button" className="btn btn-ghost text-danger" onClick={remove}>
              Zmazať
            </button>
          )}
          <button type="button" className="btn ml-auto" onClick={onClose}>
            Zrušiť
          </button>
          <button type="submit" form="loan-form" className="btn btn-primary" disabled={!valid}>
            Uložiť
          </button>
        </>
      }
    >
      <form id="loan-form" onSubmit={submit} className="space-y-4">
        <Segmented
          label="Kto spláca"
          className="w-full"
          value={direction}
          onChange={setDirection}
          options={[
            { value: 'owe', label: 'Splácam ja' },
            { value: 'owed', label: 'Splácajú mne' },
          ]}
        />
        <div>
          <label className="label" htmlFor="loan-name">
            Názov
          </label>
          <input
            id="loan-name"
            className="field"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={200}
            placeholder="napr. Hypotéka, Úver na auto"
            autoFocus={!loan}
            required
          />
        </div>
        <div>
          <label className="label" htmlFor="loan-category">
            Skupina (nepovinné)
          </label>
          <input
            id="loan-category"
            className="field"
            list="loan-categories"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            maxLength={100}
            placeholder="napr. Firemné, Súkromné"
          />
          <datalist id="loan-categories">
            {categories.map((c) => (
              <option key={c} value={c} />
            ))}
          </datalist>
        </div>
        <div>
          <label className="label" htmlFor="loan-counterparty">
            {direction === 'owe' ? 'Veriteľ (banka alebo človek)' : 'Kto mi spláca'}
          </label>
          <input
            id="loan-counterparty"
            className="field"
            value={counterparty}
            onChange={(e) => setCounterparty(e.target.value)}
            maxLength={200}
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label" htmlFor="loan-principal">
              Výška úveru (€)
            </label>
            <input
              id="loan-principal"
              className="field tabular-nums"
              inputMode="decimal"
              value={principal}
              onChange={(e) => setPrincipal(e.target.value)}
              placeholder="0,00"
              aria-invalid={principalValue === null}
            />
          </div>
          <div>
            <label className="label" htmlFor="loan-rate">
              Úrok (% ročne)
            </label>
            <input
              id="loan-rate"
              className="field tabular-nums"
              inputMode="decimal"
              value={rate}
              onChange={(e) => setRate(e.target.value)}
              placeholder="0"
              aria-invalid={rateValue === null}
            />
          </div>
        </div>

        {!loan && (
          <div className="space-y-4 rounded-2xl bg-sunken/70 p-3.5">
            <p className="text-sm font-bold">Splátkový kalendár</p>
            <ScheduleFields {...schedule} />
            {schedule.rows.length > 0 && (
              <p className="text-xs text-muted">
                Vytvorí sa {schedule.rows.length} mesačných splátok, posledná {formatDate(schedule.rows[schedule.rows.length - 1].due_date)}, spolu{' '}
                {formatMoney(schedule.rows.reduce((sum, r) => sum + r.amount, 0))}. Jednotlivé splátky sa dajú neskôr upraviť.
              </p>
            )}
          </div>
        )}

        <div>
          <label className="label" htmlFor="loan-note">
            Poznámka
          </label>
          <textarea
            id="loan-note"
            className="field min-h-16"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            maxLength={4000}
            placeholder="Číslo zmluvy, fixácia, podmienky…"
          />
        </div>
      </form>
    </Dialog>
  )
}

/** Pridanie ďalších splátok do kalendára (jednej alebo celej série). */
export function AddPaymentsDialog({ loan, existing, onClose }: { loan: Loan; existing: number; onClose: () => void }) {
  const { store, today } = useStore()
  // Ak kalendár ešte nie je, splátka sa navrhne z výšky úveru; inak ju zadá človek sám.
  const schedule = useSchedule(existing > 0 ? 0 : loan.principal, loan.interest_rate, today)

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (schedule.rows.length === 0) return
    store.addLoanPayments(loan.id, schedule.rows)
    onClose()
  }

  return (
    <Dialog
      open
      onClose={onClose}
      title="Pridať splátky"
      footer={
        <>
          <button type="button" className="btn ml-auto" onClick={onClose}>
            Zrušiť
          </button>
          <button type="submit" form="payments-form" className="btn btn-primary" disabled={schedule.rows.length === 0}>
            Pridať
          </button>
        </>
      }
    >
      <form id="payments-form" onSubmit={submit} className="space-y-4">
        <p className="text-sm text-muted">Jedna splátka alebo celá mesačná séria – stačí zadať počet, prvý termín a sumu.</p>
        <ScheduleFields {...schedule} />
      </form>
    </Dialog>
  )
}
