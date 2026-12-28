import { diffDays } from './dates'
import { roundCents } from './money'
import type { Debt, DebtCost } from './types'

export interface DebtSummary {
  principal: number
  /** Počet dní omeškania (0, ak dlh ešte nie je splatný alebo nemá splatnosť). */
  daysLate: number
  interest: number
  costs: number
  total: number
  paid: boolean
}

/**
 * Jednoduchý (nezložený) úrok z omeškania: istina × ročná sadzba × dni / 365.
 * Omeškanie sa počíta odo dňa nasledujúceho po splatnosti do dňa úhrady, inak do dneška.
 */
export function debtSummary(debt: Debt, costs: DebtCost[], today: string): DebtSummary {
  const until = debt.paid_on ?? today
  const daysLate = debt.due_date ? Math.max(0, diffDays(until, debt.due_date)) : 0
  const interest = roundCents((debt.amount * debt.interest_rate * daysLate) / 36_500)
  const costSum = roundCents(costs.reduce((sum, c) => sum + c.amount, 0))
  return {
    principal: debt.amount,
    daysLate,
    interest,
    costs: costSum,
    total: roundCents(debt.amount + interest + costSum),
    paid: debt.paid_on !== null,
  }
}

export interface DebtTotals {
  principal: number
  interest: number
  costs: number
  total: number
  count: number
}

export function sumDebts(summaries: DebtSummary[]): DebtTotals {
  const totals = { principal: 0, interest: 0, costs: 0, total: 0, count: summaries.length }
  for (const s of summaries) {
    totals.principal += s.principal
    totals.interest += s.interest
    totals.costs += s.costs
    totals.total += s.total
  }
  return {
    principal: roundCents(totals.principal),
    interest: roundCents(totals.interest),
    costs: roundCents(totals.costs),
    total: roundCents(totals.total),
    count: totals.count,
  }
}

/** Návrh textu poďakovania – človek si ho upraví podľa seba. */
export function draftThanks(person: string, reason: string): string {
  const first = person.trim().split(/\s+/)[0] ?? ''
  const what = reason.trim().replace(/[.!\s]+$/, '')
  const body = what ? `chcem sa Ti úprimne poďakovať – ${what.charAt(0).toLowerCase()}${what.slice(1)}.` : 'chcem sa Ti úprimne poďakovať.'
  return `${first ? `Ahoj ${first}, ` : ''}${first ? body : body.charAt(0).toUpperCase() + body.slice(1)} Veľmi si to vážim a nezabudnem na to. Ďakujem!`
}

/** Iniciály do krúžku pri mene: „Ján Novák“ → „JN“. */
export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return '?'
  const letters = parts.length === 1 ? parts[0].slice(0, 2) : parts[0][0] + parts[parts.length - 1][0]
  return letters.toUpperCase()
}

/** Stála farba podľa mena, aby mal každý človek „svoj“ krúžok. */
export function nameHue(name: string): number {
  let hash = 0
  for (const ch of name) hash = (hash * 31 + ch.codePointAt(0)!) % 360
  return hash
}
