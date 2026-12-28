import { ChevronLeft, Pencil, Plus, Trash2 } from 'lucide-react'
import { useMemo, useState, type CSSProperties } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router'
import { MoneyCount, Segmented } from '../components/apple'
import { useConfirm } from '../components/confirm'
import { AddPaymentsDialog, LoanDialog } from '../components/loans'
import { CheckCircle } from '../components/ui'
import { formatDate } from '../lib/dates'
import { loanSummary, sortPayments } from '../lib/loans'
import { formatMoney } from '../lib/money'
import { plural } from '../lib/text'
import { useStore } from '../state/StoreContext'

type Tab = 'open' | 'paid' | 'all'

export function LoanDetail() {
  const { id } = useParams()
  const { store, data, today } = useStore()
  const navigate = useNavigate()
  const confirm = useConfirm()
  const [tab, setTab] = useState<Tab>('open')
  const [dialog, setDialog] = useState<'edit' | 'add' | null>(null)

  const loan = data.loans.find((l) => l.id === id)
  const payments = useMemo(() => sortPayments(data.loan_payments.filter((p) => p.loan_id === id)), [data.loan_payments, id])
  const summary = useMemo(() => loanSummary(payments, today, loan?.principal ?? 0), [payments, today, loan?.principal])
  if (!loan) return <Navigate to="/uvery" replace />

  const open = payments.filter((p) => p.paid_on === null)
  const paid = payments.filter((p) => p.paid_on !== null)
  const list = tab === 'open' ? open : tab === 'paid' ? [...paid].reverse() : payments
  const mine = loan.direction === 'owe'

  const clearOpen = async () => {
    const ok = await confirm({
      title: 'Zmazať nezaplatené splátky?',
      message: `Z kalendára sa odstráni ${open.length} ${plural(open.length, 'nezaplatená splátka', 'nezaplatené splátky', 'nezaplatených splátok')}. Zaplatené zostanú.`,
      confirmLabel: 'Zmazať',
      danger: true,
    })
    if (ok) store.deleteLoanPayments(open.map((p) => p.id))
  }

  return (
    <>
      <Link to="/uvery" className="rise -ml-1.5 mb-2 inline-flex items-center gap-0.5 text-[0.95rem] font-semibold text-accent">
        <ChevronLeft size={20} aria-hidden />
        Úvery
      </Link>

      <div className="rise mb-5 flex items-end justify-between gap-3">
        <div className="min-w-0">
          <h1 className="large-title">{loan.name}</h1>
          <p className="mt-1 text-[0.95rem] text-muted">
            {loan.category ? `${loan.category} · ` : ''}
            {mine ? 'Splácam' : 'Splácajú mne'}
            {loan.counterparty && ` · ${loan.counterparty}`}
            {loan.interest_rate > 0 && ` · úrok ${String(loan.interest_rate).replace('.', ',')} % ročne`}
          </p>
        </div>
        <button type="button" className="btn pressable flex-none rounded-full max-sm:w-10 max-sm:px-0" onClick={() => setDialog('edit')} aria-label="Upraviť úver">
          <Pencil size={16} aria-hidden />
          <span className="max-sm:hidden">Upraviť</span>
        </button>
      </div>

      <div
        className="hero-card rise mb-6"
        style={{ '--h1': mine ? '#3478f6' : '#30b566', '--h2': mine ? '#1b2a6b' : '#0f5132', '--i': 1 } as CSSProperties}
      >
        <div className="text-sm font-semibold text-white/80">{mine ? 'Zostáva splatiť' : 'Zostáva mi dostať'}</div>
        <MoneyCount value={summary.remaining} className="mt-2 block text-[2.6rem] font-extrabold leading-none tracking-tight sm:text-5xl" />
        <div
          className="mt-4 h-2 overflow-hidden rounded-full bg-white/20"
          role="progressbar"
          aria-label="Splatené"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={summary.percent}
        >
          <div className="h-full rounded-full bg-white transition-[width] duration-700" style={{ width: `${summary.percent}%` }} />
        </div>
        <dl className="mt-4 grid grid-cols-2 gap-3 text-sm sm:grid-cols-3">
          <div>
            <dt className="text-xs text-white/65">Zaplatené</dt>
            <dd className="mt-0.5 font-bold tabular-nums">{formatMoney(summary.paid)}</dd>
          </div>
          <div className="order-first col-span-2 sm:order-none sm:col-span-1">
            <dt className="text-xs text-white/65">Najbližšia splátka</dt>
            <dd className="mt-0.5 font-bold tabular-nums">
              {summary.next ? `${formatMoney(summary.next.amount)} · ${formatDate(summary.next.due_date)}` : 'žiadna'}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-white/65">Posledná splátka</dt>
            <dd className="mt-0.5 font-bold tabular-nums">{summary.lastDue ? formatDate(summary.lastDue) : 'nezadaná'}</dd>
          </div>
        </dl>
        {loan.principal > 0 && (
          <p className="mt-3 text-xs text-white/65">
            Výška úveru {formatMoney(loan.principal)} · podľa kalendára spolu {formatMoney(summary.total)}
          </p>
        )}
      </div>

      {loan.note && <p className="card mb-6 whitespace-pre-wrap px-4 py-3 text-sm text-muted">{loan.note}</p>}

      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <h2 className="section-title">Splátkový kalendár</h2>
        <div className="flex gap-2">
          {open.length > 0 && (
            <button type="button" className="btn btn-ghost text-danger" onClick={() => void clearOpen()}>
              Zmazať nezaplatené
            </button>
          )}
          <button type="button" className="btn btn-primary pressable rounded-full" onClick={() => setDialog('add')}>
            <Plus size={17} aria-hidden />
            Pridať splátky
          </button>
        </div>
      </div>

      <Segmented
        label="Zobraziť splátky"
        className="mb-4 w-full sm:w-auto"
        value={tab}
        onChange={setTab}
        options={[
          { value: 'open', label: `Čakajú (${open.length})` },
          { value: 'paid', label: `Zaplatené (${paid.length})` },
          { value: 'all', label: 'Všetky' },
        ]}
      />

      {list.length > 0 ? (
        <ul key={tab} className="card inset-group">
          {list.map((p, i) => {
            const done = p.paid_on !== null
            const late = !done && p.due_date < today
            return (
              <li key={p.id} className="inset-row row-in" style={{ '--i': Math.min(i, 14), '--sep': '3.4rem' } as CSSProperties}>
                <CheckCircle
                  checked={done}
                  size="lg"
                  label={done ? 'Vrátiť medzi nezaplatené' : `Označiť splátku ${formatMoney(p.amount)} ako zaplatenú`}
                  onToggle={() => store.updateLoanPayment(p.id, { paid_on: done ? null : today })}
                />
                <span className="min-w-0 flex-1">
                  <span className={`block font-semibold tabular-nums ${done ? 'text-muted' : late ? 'text-danger' : ''}`}>
                    {formatDate(p.due_date)}
                  </span>
                  <span className="block text-xs text-muted">
                    {done ? `Zaplatené ${formatDate(p.paid_on!)}` : late ? 'Po termíne' : p.id === summary.next?.id ? 'Najbližšia splátka' : 'Čaká'}
                  </span>
                </span>
                <span className={`flex-none font-bold tabular-nums ${done ? 'text-muted line-through' : ''}`}>{formatMoney(p.amount)}</span>
                <button
                  type="button"
                  className="btn btn-ghost btn-icon -mr-2 text-muted"
                  aria-label={`Odstrániť splátku z ${formatDate(p.due_date)}`}
                  onClick={() => store.deleteLoanPayments([p.id])}
                >
                  <Trash2 size={16} aria-hidden />
                </button>
              </li>
            )
          })}
        </ul>
      ) : (
        <div className="card inset-group px-6 py-8 text-center text-sm text-muted">
          {payments.length === 0
            ? 'Kalendár je prázdny. Pridajte splátky – stačí počet, prvý termín a suma.'
            : tab === 'open'
              ? 'Všetko je zaplatené.'
              : 'Zatiaľ nie je zaplatená žiadna splátka.'}
        </div>
      )}

      {dialog === 'edit' && <LoanDialog loan={loan} onClose={() => setDialog(null)} onDeleted={() => void navigate('/uvery', { replace: true })} />}
      {dialog === 'add' && <AddPaymentsDialog loan={loan} existing={payments.length} onClose={() => setDialog(null)} />}
    </>
  )
}
