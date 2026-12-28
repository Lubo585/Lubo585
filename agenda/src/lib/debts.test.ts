import { describe, expect, it } from 'vitest'
import { debtSummary, draftThanks, initials, sumDebts } from './debts'
import { parseAmount, roundCents } from './money'
import type { Debt, DebtCost } from './types'

const debt = (patch: Partial<Debt> = {}): Debt => ({
  id: 'd1',
  debtor: 'Ján Vzorový',
  kind: 'person',
  reason: 'Pôžička',
  amount: 10_000,
  due_date: '2026-01-01',
  interest_rate: 10,
  note: '',
  paid_on: null,
  created_at: '',
  updated_at: '',
  ...patch,
})

const cost = (amount: number): DebtCost => ({ id: 'c', debt_id: 'd1', title: 'Poplatok', amount, incurred_on: null, created_at: '' })

describe('debtSummary', () => {
  it('počíta úrok z omeškania odo dňa po splatnosti', () => {
    const s = debtSummary(debt(), [], '2027-01-01')
    expect(s.daysLate).toBe(365)
    expect(s.interest).toBe(1000)
    expect(s.total).toBe(11_000)
  })

  it('pred splatnosťou a bez splatnosti úrok nebeží', () => {
    expect(debtSummary(debt(), [], '2025-12-01').interest).toBe(0)
    expect(debtSummary(debt({ due_date: null }), [], '2030-01-01').daysLate).toBe(0)
  })

  it('po úhrade sa úrok zastaví na dni úhrady', () => {
    const s = debtSummary(debt({ paid_on: '2026-01-31' }), [], '2030-01-01')
    expect(s.daysLate).toBe(30)
    expect(s.interest).toBe(82.19)
    expect(s.paid).toBe(true)
  })

  it('pripočíta vedľajšie náklady', () => {
    const s = debtSummary(debt({ interest_rate: 0 }), [cost(40), cost(125.5)], '2026-06-01')
    expect(s.costs).toBe(165.5)
    expect(s.total).toBe(10_165.5)
  })
})

describe('sumDebts', () => {
  it('sčíta istiny, úroky aj náklady', () => {
    const a = debtSummary(debt(), [cost(40)], '2027-01-01')
    const b = debtSummary(debt({ amount: 500, interest_rate: 0 }), [], '2027-01-01')
    expect(sumDebts([a, b])).toEqual({ principal: 10_500, interest: 1000, costs: 40, total: 11_540, count: 2 })
  })
})

describe('parseAmount', () => {
  it('rozumie slovenskému aj anglickému zápisu', () => {
    expect(parseAmount('1 234,50')).toBe(1234.5)
    expect(parseAmount('1234.5')).toBe(1234.5)
    expect(parseAmount('1.234,50 €')).toBe(1234.5)
    expect(parseAmount('1,234.50')).toBe(1234.5)
    expect(parseAmount('9,5 %')).toBe(9.5)
  })

  it('odmietne nezmysel a záporné číslo', () => {
    expect(parseAmount('')).toBeNull()
    expect(parseAmount('abc')).toBeNull()
    expect(parseAmount('-5')).toBeNull()
  })

  it('zaokrúhľuje na centy', () => {
    expect(roundCents(1.005)).toBe(1.01)
    expect(roundCents(0.1 + 0.2)).toBe(0.3)
  })
})

describe('texty', () => {
  it('navrhne poďakovanie s krstným menom', () => {
    expect(draftThanks('Peter Horák', 'Pomohol mi so sťahovaním.')).toBe(
      'Ahoj Peter, chcem sa Ti úprimne poďakovať – pomohol mi so sťahovaním. Veľmi si to vážim a nezabudnem na to. Ďakujem!',
    )
    expect(draftThanks('', '')).toBe('Chcem sa Ti úprimne poďakovať. Veľmi si to vážim a nezabudnem na to. Ďakujem!')
  })

  it('iniciály', () => {
    expect(initials('Ján Novák')).toBe('JN')
    expect(initials('Alfa')).toBe('AL')
    expect(initials('  ')).toBe('?')
  })
})
