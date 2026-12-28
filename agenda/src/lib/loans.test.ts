import { describe, expect, it } from 'vitest'
import { addMonths, annuity, buildSchedule, groupLoans, loanCategories, loanSummary } from './loans'
import type { Loan, LoanPayment } from './types'

const pay = (due: string, amount: number, paid: string | null = null): LoanPayment => ({
  id: due,
  loan_id: 'l1',
  due_date: due,
  amount,
  paid_on: paid,
  created_at: due,
})

describe('addMonths', () => {
  it('drží deň v mesiaci a skracuje ho na koniec kratšieho mesiaca', () => {
    expect(addMonths('2027-01-15', 1)).toBe('2027-02-15')
    expect(addMonths('2027-01-31', 1)).toBe('2027-02-28')
    expect(addMonths('2027-01-31', 2)).toBe('2027-03-31')
    expect(addMonths('2027-11-30', 3)).toBe('2028-02-29')
  })
})

describe('annuity', () => {
  it('bez úroku rozdelí istinu rovnomerne', () => {
    expect(annuity(12_000, 0, 12)).toBe(1000)
  })

  it('s úrokom dá bežnú anuitnú splátku', () => {
    // 100 000 € na 30 rokov pri 4 % ročne ≈ 477,42 € mesačne
    expect(annuity(100_000, 4, 360)).toBe(477.42)
  })

  it('pri nezmyselných vstupoch vráti nulu', () => {
    expect(annuity(0, 5, 12)).toBe(0)
    expect(annuity(1000, 5, 0)).toBe(0)
  })
})

describe('buildSchedule', () => {
  it('vytvorí mesačné splátky', () => {
    expect(buildSchedule('2027-01-31', 3, 250)).toEqual([
      { due_date: '2027-01-31', amount: 250 },
      { due_date: '2027-02-28', amount: 250 },
      { due_date: '2027-03-31', amount: 250 },
    ])
  })
})

describe('loanSummary', () => {
  it('zostatok je súčet nezaplatených splátok', () => {
    const s = loanSummary(
      [pay('2027-03-10', 500), pay('2027-01-10', 500, '2027-01-09'), pay('2027-02-10', 500), pay('2027-04-10', 500)],
      '2027-02-20',
    )
    expect(s.total).toBe(2000)
    expect(s.paid).toBe(500)
    expect(s.remaining).toBe(1500)
    expect(s.percent).toBe(25)
    expect(s.next?.due_date).toBe('2027-02-10')
    expect(s.overdueCount).toBe(1)
    expect(s.overdueAmount).toBe(500)
    expect(s.lastDue).toBe('2027-04-10')
  })

  it('prázdny kalendár', () => {
    const s = loanSummary([], '2027-01-01')
    expect(s).toMatchObject({ total: 0, remaining: 0, percent: 0, next: null, lastDue: null })
  })

  it('úver bez kalendára má zostatok rovný výške úveru', () => {
    const s = loanSummary([], '2027-01-01', 600_000)
    expect(s).toMatchObject({ total: 600_000, remaining: 600_000, paid: 0, percent: 0, count: 0 })
  })

  it('s kalendárom sa výška úveru do zostatku nepočíta', () => {
    expect(loanSummary([pay('2027-01-10', 500)], '2027-01-01', 600_000).remaining).toBe(500)
  })
})

describe('groupLoans', () => {
  const loan = (name: string, category: string, created: string, direction: Loan['direction'] = 'owe'): Loan => ({
    id: name,
    name,
    counterparty: '',
    direction,
    category,
    principal: 100,
    interest_rate: 0,
    note: '',
    created_at: created,
    updated_at: created,
  })
  const row = (l: Loan) => ({ loan: l, summary: loanSummary([], '2027-01-01', l.principal) })

  it('skupiny idú v poradí vzniku a sčítavajú zostatky podľa smeru', () => {
    const groups = groupLoans([
      row(loan('B', 'Súkromné', '2027-01-03')),
      row(loan('A', '', '2027-01-01')),
      row(loan('C', 'Firemné', '2027-01-02')),
      row(loan('D', 'Firemné', '2027-01-04', 'owed')),
    ])
    expect(groups.map((g) => g.category)).toEqual(['', 'Firemné', 'Súkromné'])
    expect(groups[1].items.map((r) => r.loan.name)).toEqual(['C', 'D'])
    expect(groups[1]).toMatchObject({ iOwe: 100, owedToMe: 100 })
  })

  it('zoznam skupín je bez prázdnych a bez opakovania', () => {
    expect(loanCategories([loan('A', '', '1'), loan('B', 'Súkromné', '2'), loan('C', ' Súkromné ', '3'), loan('D', 'Firemné', '4')])).toEqual([
      'Firemné',
      'Súkromné',
    ])
  })
})
