import { parseDate, toDateStr } from './dates'
import { roundCents } from './money'
import type { Loan, LoanPayment } from './types'

/** Posunie dátum o celé mesiace; 31. deň sa v kratšom mesiaci skráti na jeho posledný deň. */
export function addMonths(date: string, months: number): string {
  const d = parseDate(date)
  const day = d.getDate()
  const target = new Date(d.getFullYear(), d.getMonth() + months, 1)
  const lastDay = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate()
  target.setDate(Math.min(day, lastDay))
  return toDateStr(target)
}

/** Rovnaká mesačná (anuitná) splátka pre istinu, ročný úrok v % a počet splátok. */
export function annuity(principal: number, ratePercent: number, count: number): number {
  if (count <= 0 || principal <= 0) return 0
  const r = ratePercent / 1200
  if (r === 0) return roundCents(principal / count)
  return roundCents((principal * r) / (1 - (1 + r) ** -count))
}

/** Mesačný kalendár: `count` splátok po `amount`, prvá v deň `first`. */
export function buildSchedule(first: string, count: number, amount: number): { due_date: string; amount: number }[] {
  return Array.from({ length: Math.max(0, Math.floor(count)) }, (_, i) => ({ due_date: addMonths(first, i), amount }))
}

export interface LoanSummary {
  total: number
  paid: number
  /** Zostatok = súčet nezaplatených splátok. */
  remaining: number
  count: number
  paidCount: number
  percent: number
  /** Najbližšia nezaplatená splátka. */
  next: LoanPayment | null
  overdueCount: number
  overdueAmount: number
  /** Deň poslednej splátky kalendára. */
  lastDue: string | null
}

export function sortPayments(payments: LoanPayment[]): LoanPayment[] {
  return [...payments].sort((a, b) => a.due_date.localeCompare(b.due_date) || a.created_at.localeCompare(b.created_at))
}

export function loanSummary(payments: LoanPayment[], today: string): LoanSummary {
  const sorted = sortPayments(payments)
  let total = 0
  let paid = 0
  let paidCount = 0
  let overdueCount = 0
  let overdueAmount = 0
  let next: LoanPayment | null = null
  for (const p of sorted) {
    total += p.amount
    if (p.paid_on) {
      paid += p.amount
      paidCount += 1
      continue
    }
    next ??= p
    if (p.due_date < today) {
      overdueCount += 1
      overdueAmount += p.amount
    }
  }
  total = roundCents(total)
  paid = roundCents(paid)
  return {
    total,
    paid,
    remaining: roundCents(total - paid),
    count: sorted.length,
    paidCount,
    percent: total > 0 ? Math.round((paid / total) * 100) : 0,
    next,
    overdueCount,
    overdueAmount: roundCents(overdueAmount),
    lastDue: sorted.length > 0 ? sorted[sorted.length - 1].due_date : null,
  }
}

export const LOAN_DIRECTION_LABEL: Record<Loan['direction'], string> = {
  owe: 'Splácam ja',
  owed: 'Splácajú mne',
}
