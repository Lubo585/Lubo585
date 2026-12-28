import { ArrowDownLeft, ArrowUpRight, ChevronRight, Landmark, Plus } from 'lucide-react'
import { useMemo, useState, type CSSProperties } from 'react'
import { Link } from 'react-router'
import { LargeTitle, MoneyCount } from '../components/apple'
import { LoanDialog } from '../components/loans'
import { ProgressRing } from '../components/motion'
import { CheckCircle } from '../components/ui'
import { formatDate, formatDue } from '../lib/dates'
import { groupLoans, loanSummary, NO_CATEGORY, type LoanSummary } from '../lib/loans'
import { formatMoney } from '../lib/money'
import type { Loan, LoanPayment } from '../lib/types'
import { useStore } from '../state/StoreContext'

interface LoanRow {
  loan: Loan
  summary: LoanSummary
}

/** Úvery so zostatkami a najbližšie splátky naprieč všetkými kalendármi. */
export function Loans() {
  const { store, data, today } = useStore()
  const [creating, setCreating] = useState(false)

  const rows = useMemo<LoanRow[]>(() => {
    const byLoan = new Map<string, LoanPayment[]>()
    for (const p of data.loan_payments) {
      const list = byLoan.get(p.loan_id)
      if (list) list.push(p)
      else byLoan.set(p.loan_id, [p])
    }
    return data.loans
      .map((loan) => ({ loan, summary: loanSummary(byLoan.get(loan.id) ?? [], today, loan.principal) }))
      .sort((a, b) => Number(a.summary.remaining === 0) - Number(b.summary.remaining === 0) || b.summary.remaining - a.summary.remaining)
  }, [data.loans, data.loan_payments, today])

  // Kým žiadny úver nemá skupinu, ostáva jeden zoznam zoradený podľa zostatku.
  const groups = useMemo(() => {
    const grouped = groupLoans(rows)
    return grouped.some((g) => g.category !== '') ? grouped : [{ category: '', items: rows, iOwe: 0, owedToMe: 0 }]
  }, [rows])
  const hasGroups = groups.length > 1 || groups[0]?.category !== ''

  const loanById = useMemo(() => new Map(data.loans.map((l) => [l.id, l])), [data.loans])
  const upcoming = useMemo(
    () =>
      data.loan_payments
        .filter((p) => p.paid_on === null && loanById.has(p.loan_id))
        .sort((a, b) => a.due_date.localeCompare(b.due_date))
        .slice(0, 6),
    [data.loan_payments, loanById],
  )

  const iOwe = rows.filter((r) => r.loan.direction === 'owe').reduce((sum, r) => sum + r.summary.remaining, 0)
  const owedToMe = rows.filter((r) => r.loan.direction === 'owed').reduce((sum, r) => sum + r.summary.remaining, 0)
  const next = upcoming[0]

  return (
    <>
      <LargeTitle
        title="Úvery"
        subtitle="Zostatky a splátkové kalendáre."
        action={
          <button type="button" className="btn btn-primary pressable rounded-full" onClick={() => setCreating(true)}>
            <Plus size={18} aria-hidden />
            Pridať
          </button>
        }
      />

      <div className="hero-card rise mb-6" style={{ '--h1': '#3478f6', '--h2': '#1b2a6b', '--i': 1 } as CSSProperties}>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <div className="flex items-center gap-2 text-sm font-semibold text-white/80">
              <ArrowUpRight size={16} aria-hidden />
              Zostáva mi splatiť
            </div>
            <MoneyCount value={iOwe} className="mt-2 block text-[2.4rem] font-extrabold leading-none tracking-tight sm:text-5xl" />
          </div>
          {owedToMe > 0 && (
            <div>
              <div className="flex items-center gap-2 text-sm font-semibold text-white/80">
                <ArrowDownLeft size={16} aria-hidden />
                Majú mi splatiť
              </div>
              <MoneyCount value={owedToMe} className="mt-2 block text-[2.4rem] font-extrabold leading-none tracking-tight sm:text-5xl" />
            </div>
          )}
        </div>
        <p className="mt-4 border-t border-white/15 pt-3.5 text-sm text-white/85">
          {next ? (
            <>
              Najbližšia splátka: <span className="font-bold text-white">{formatMoney(next.amount)}</span> ·{' '}
              {formatDate(next.due_date)} · {loanById.get(next.loan_id)!.name}
            </>
          ) : (
            'Žiadna splátka nie je naplánovaná.'
          )}
        </p>
      </div>

      {rows.length === 0 ? (
        <div className="card inset-group row-in px-6 py-10 text-center">
          <p className="font-semibold">Zatiaľ tu nemáte žiadny úver</p>
          <p className="mx-auto mt-1 max-w-sm text-sm text-muted">
            Pridajte úver, zadajte počet splátok a kalendár sa vytvorí sám. Potom už len odškrtávate zaplatené splátky a
            zostatok sa prepočíta.
          </p>
          <button type="button" className="btn btn-primary pressable mt-4" onClick={() => setCreating(true)}>
            Pridať úver
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <div className="space-y-6">
            {groups.map((group, g) => (
              <section key={group.category} aria-labelledby={`loans-group-${g}`}>
                <div className="mb-2 flex items-baseline justify-between gap-3">
                  <h2 id={`loans-group-${g}`} className="section-title">
                    {hasGroups ? group.category || NO_CATEGORY : 'Zostatky'}
                  </h2>
                  {hasGroups && (
                    <span className="text-sm font-bold tabular-nums text-muted">
                      {formatMoney(group.iOwe)}
                      {group.owedToMe > 0 && ` · mne ${formatMoney(group.owedToMe)}`}
                    </span>
                  )}
                </div>
                <ul className="card inset-group">
                  {group.items.map(({ loan, summary }, i) => (
                    <li key={loan.id} className="row-in" style={{ '--i': i } as CSSProperties}>
                      <Link to={`/uvery/${loan.id}`} className="inset-row" style={{ '--sep': '5.1rem' } as CSSProperties}>
                        <ProgressRing
                          percent={summary.percent}
                          size={52}
                          stroke={5}
                          label={`Splatené ${summary.percent} %`}
                          className={loan.direction === 'owe' ? 'text-[#3478f6]' : 'text-ok'}
                        >
                          <span className="text-[0.7rem] font-bold tabular-nums text-ink">{summary.percent}%</span>
                        </ProgressRing>
                        <span className="min-w-0 flex-1">
                          <span className="line-clamp-2 font-semibold leading-snug">{loan.name}</span>
                          <span className="block truncate text-sm text-muted">
                            {loan.direction === 'owe' ? 'Splácam' : 'Splácajú mne'}
                            {loan.counterparty && ` · ${loan.counterparty}`}
                          </span>
                          <span className="mt-0.5 block text-xs text-muted">
                            {summary.count === 0
                              ? 'Bez splátkového kalendára'
                              : `Zaplatené ${summary.paidCount} z ${summary.count} splátok`}
                            {summary.overdueCount > 0 && (
                              <span className="font-semibold text-danger"> · {summary.overdueCount} po termíne</span>
                            )}
                          </span>
                        </span>
                        <span className="flex-none text-right">
                          <span className="block font-extrabold tabular-nums">{formatMoney(summary.remaining)}</span>
                          <span className="block text-xs text-muted">zostatok</span>
                        </span>
                        <ChevronRight size={18} className="-mr-1 hidden flex-none text-muted/70 sm:block" aria-hidden />
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>

          <section aria-labelledby="loans-upcoming-title">
            <h2 id="loans-upcoming-title" className="section-title mb-2">
              Najbližšie splátky
            </h2>
            {upcoming.length > 0 ? (
              <ul className="card inset-group">
                {upcoming.map((p, i) => {
                  const loan = loanById.get(p.loan_id)!
                  const late = p.due_date < today
                  return (
                    <li key={p.id} className="inset-row row-in" style={{ '--i': i, '--sep': '3.4rem' } as CSSProperties}>
                      <CheckCircle
                        checked={false}
                        size="lg"
                        label={`Označiť splátku ${formatMoney(p.amount)} ako zaplatenú`}
                        onToggle={() => store.updateLoanPayment(p.id, { paid_on: today })}
                      />
                      <Link to={`/uvery/${loan.id}`} className="min-w-0 flex-1">
                        <span className={`block text-sm font-semibold ${late ? 'text-danger' : ''}`}>
                          {late ? 'Po termíne · ' : ''}
                          {formatDue(p.due_date, today)}
                        </span>
                        <span className="block truncate text-xs text-muted">{loan.name}</span>
                      </Link>
                      <span className="flex-none font-bold tabular-nums">{formatMoney(p.amount)}</span>
                    </li>
                  )
                })}
              </ul>
            ) : (
              <div className="card inset-group flex items-center gap-3 px-4 py-5 text-sm text-muted">
                <Landmark size={18} aria-hidden />
                Všetky splátky sú zaplatené.
              </div>
            )}
          </section>
        </div>
      )}

      {creating && <LoanDialog onClose={() => setCreating(false)} />}
    </>
  )
}
