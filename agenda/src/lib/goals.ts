import { parseDate } from './dates'
import type { Goal, GoalCategory, GoalStatus, GoalStep } from './types'

export interface GoalProgress {
  /** 0–100, zaokrúhlené na zobrazenie. */
  percent: number
  ratio: number
  doneSteps: number
  totalSteps: number
}

/**
 * Percento cieľa – rovnaké pravidlá ako pri úlohe:
 * splnený cieľ má 100 %, inak podiel hotových krokov, bez krokov 0 %.
 */
export function goalProgress(goal: Goal, steps: GoalStep[]): GoalProgress {
  const totalSteps = steps.length
  const doneSteps = steps.reduce((n, s) => n + (s.is_done ? 1 : 0), 0)
  let ratio = 0
  if (goal.status === 'done') ratio = 1
  else if (totalSteps > 0) ratio = doneSteps / totalSteps
  return { percent: Math.round(ratio * 100), ratio, doneSteps, totalSteps }
}

/** Stav cieľa po zmene krokov; null = bez zmeny. */
export function statusFromSteps(goal: Goal, steps: GoalStep[]): GoalStatus | null {
  if (steps.length === 0) return null
  const allDone = steps.every((s) => s.is_done)
  if (allDone) return goal.status === 'done' ? null : 'done'
  return goal.status === 'done' ? 'active' : null
}

/** Kroky v poradí, v akom sa majú robiť: podľa termínu, bez termínu podľa poradia. */
export function compareSteps(a: GoalStep, b: GoalStep): number {
  if (a.due_date && b.due_date && a.due_date !== b.due_date) return a.due_date.localeCompare(b.due_date)
  if (a.due_date && !b.due_date) return -1
  if (!a.due_date && b.due_date) return 1
  return a.position - b.position || a.created_at.localeCompare(b.created_at)
}

export function nextStep(steps: GoalStep[]): GoalStep | undefined {
  return steps.filter((s) => !s.is_done).sort(compareSteps)[0]
}

/**
 * Rok, ktorý sa zobrazí ako prvý: najbližší rok s nesplneným cieľom,
 * inak aktuálny rok (od polovice decembra už ten nasledujúci).
 */
export function defaultGoalYear(goals: Goal[], today: string): number {
  const current = Number(today.slice(0, 4))
  const years = goals.filter((g) => g.status !== 'done' && g.year >= current).map((g) => g.year)
  if (years.length > 0) return Math.min(...years)
  return today.slice(5) >= '12-15' ? current + 1 : current
}

export function quarterOf(date: string): 1 | 2 | 3 | 4 {
  return (Math.floor((Number(date.slice(5, 7)) - 1) / 3) + 1) as 1 | 2 | 3 | 4
}

/** Koľko z daného roka už uplynulo (0–1). */
export function yearElapsed(year: number, today: string): number {
  const start = new Date(year, 0, 1).getTime()
  const end = new Date(year + 1, 0, 1).getTime()
  const now = parseDate(today).getTime()
  return Math.min(1, Math.max(0, (now - start) / (end - start)))
}

/** Pozdrav podľa hodiny dňa. */
export function greeting(hour: number): string {
  if (hour >= 5 && hour < 10) return 'Dobré ráno'
  if (hour >= 10 && hour < 18) return 'Dobrý deň'
  // „Dobrú noc“ je rozlúčka, nie pozdrav – neskoro v noci preto zostáva večerný pozdrav.
  return 'Dobrý večer'
}

/** Farby prechodu, ktorý sa zobrazí, kým cieľ nemá fotku. */
export const GOAL_GRADIENT: Record<GoalCategory, [string, string]> = {
  home: ['#8a5a2b', '#2f4a3a'],
  car: ['#23272e', '#5b6777'],
  finance: ['#1f5f5b', '#7a8f2e'],
  health: ['#2c7a4b', '#1f6f8b'],
  family: ['#b0457c', '#b5791b'],
  work: ['#2b5fa8', '#3b3f8f'],
  travel: ['#1f7f9a', '#d98a3a'],
  other: ['#56606b', '#7a4bb0'],
}
