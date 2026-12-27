import { describe, expect, it } from 'vitest'
import { compareSteps, defaultGoalYear, goalProgress, greeting, nextStep, quarterOf, statusFromSteps, yearElapsed } from './goals'
import { normalizeSnapshot, type Goal, type GoalStep } from './types'

const goal = (over: Partial<Goal> = {}): Goal => ({
  id: 'g',
  title: 'Cieľ',
  why: '',
  category: 'other',
  year: 2027,
  target_date: null,
  status: 'active',
  cover_image_id: null,
  position: 0,
  created_at: '2026-12-26T10:00:00Z',
  updated_at: '2026-12-26T10:00:00Z',
  ...over,
})

const step = (id: string, is_done: boolean, due_date: string | null = null, position = 0): GoalStep => ({
  id,
  goal_id: 'g',
  title: id,
  is_done,
  due_date,
  position,
  created_at: '2026-12-26T10:00:00Z',
  updated_at: '2026-12-26T10:00:00Z',
})

describe('goalProgress', () => {
  it('počíta podiel hotových krokov', () => {
    expect(goalProgress(goal(), [step('a', true), step('b', false), step('c', false)]).percent).toBe(33)
    expect(goalProgress(goal(), [step('a', true), step('b', true)]).percent).toBe(100)
  })
  it('bez krokov je 0 %, splnený cieľ má vždy 100 %', () => {
    expect(goalProgress(goal(), []).percent).toBe(0)
    expect(goalProgress(goal({ status: 'done' }), [step('a', false)]).percent).toBe(100)
  })
})

describe('statusFromSteps', () => {
  it('všetky kroky hotové → splnený', () => {
    expect(statusFromSteps(goal(), [step('a', true), step('b', true)])).toBe('done')
  })
  it('splnený cieľ s nehotovým krokom sa znova otvorí', () => {
    expect(statusFromSteps(goal({ status: 'done' }), [step('a', true), step('b', false)])).toBe('active')
  })
  it('inak sa stav nemení', () => {
    expect(statusFromSteps(goal(), [])).toBeNull()
    expect(statusFromSteps(goal(), [step('a', true), step('b', false)])).toBeNull()
    expect(statusFromSteps(goal({ status: 'done' }), [step('a', true)])).toBeNull()
  })
})

describe('poradie krokov', () => {
  it('radí podľa termínu, kroky bez termínu idú na koniec podľa poradia', () => {
    const steps = [step('bez2', false, null, 2), step('jun', false, '2027-06-30'), step('bez1', false, null, 1), step('feb', false, '2027-02-28')]
    expect([...steps].sort(compareSteps).map((s) => s.id)).toEqual(['feb', 'jun', 'bez1', 'bez2'])
  })
  it('ďalší krok je najbližší nehotový', () => {
    expect(nextStep([step('feb', true, '2027-02-28'), step('jun', false, '2027-06-30'), step('sep', false, '2027-09-30')])?.id).toBe('jun')
    expect(nextStep([step('a', true)])).toBeUndefined()
  })
})

describe('rok a štvrťrok', () => {
  it('vyberie najbližší rok s otvoreným cieľom', () => {
    expect(defaultGoalYear([goal({ year: 2028 }), goal({ year: 2027 })], '2026-12-26')).toBe(2027)
    expect(defaultGoalYear([goal({ year: 2026, status: 'done' })], '2026-06-01')).toBe(2026)
  })
  it('bez cieľov ponúkne od polovice decembra nasledujúci rok', () => {
    expect(defaultGoalYear([], '2026-12-26')).toBe(2027)
    expect(defaultGoalYear([], '2026-12-01')).toBe(2026)
  })
  it('zaradí dátum do štvrťroka', () => {
    expect(quarterOf('2027-01-15')).toBe(1)
    expect(quarterOf('2027-06-30')).toBe(2)
    expect(quarterOf('2027-07-01')).toBe(3)
    expect(quarterOf('2027-12-31')).toBe(4)
  })
  it('počíta uplynulú časť roka', () => {
    expect(yearElapsed(2027, '2026-12-26')).toBe(0)
    expect(yearElapsed(2027, '2028-01-05')).toBe(1)
    expect(yearElapsed(2027, '2027-07-02')).toBeCloseTo(0.5, 1)
  })
})

describe('pozdrav a staré údaje', () => {
  it('zdraví podľa hodiny', () => {
    expect(greeting(7)).toBe('Dobré ráno')
    expect(greeting(13)).toBe('Dobrý deň')
    expect(greeting(20)).toBe('Dobrý večer')
    expect(greeting(2)).toBe('Dobrý večer')
  })
  it('doplní tabuľky, ktoré staršia uložená kópia nemá', () => {
    const old = { companies: [], projects: [], tasks: [], subtasks: [], attachments: [] }
    expect(normalizeSnapshot(old).goals).toEqual([])
    expect(normalizeSnapshot(old).goal_images).toEqual([])
  })
})
