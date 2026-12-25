import type { Subtask, Task } from './types'

export interface TaskProgress {
  /** 0–100, zaokrúhlené na zobrazenie. */
  percent: number
  /** 0–1, presná hodnota pre priemer projektu. */
  ratio: number
  doneSubtasks: number
  totalSubtasks: number
}

export interface ProjectProgress {
  percent: number
  doneTasks: number
  totalTasks: number
}

/**
 * Percento dokončenia úlohy:
 *  – dokončená úloha je vždy na 100 %,
 *  – inak podiel hotových podúloh,
 *  – úloha bez podúloh je na 0 %, kým ju neoznačíte ako dokončenú.
 */
export function taskProgress(task: Task, subtasks: Subtask[]): TaskProgress {
  const totalSubtasks = subtasks.length
  const doneSubtasks = subtasks.reduce((n, s) => n + (s.is_done ? 1 : 0), 0)
  let ratio = 0
  if (task.status === 'done') ratio = 1
  else if (totalSubtasks > 0) ratio = doneSubtasks / totalSubtasks
  return { percent: Math.round(ratio * 100), ratio, doneSubtasks, totalSubtasks }
}

/** Percento projektu = priemer percent jeho úloh (každá úloha má rovnakú váhu). */
export function projectProgress(tasks: Task[], progressOf: (t: Task) => TaskProgress): ProjectProgress {
  const totalTasks = tasks.length
  if (totalTasks === 0) return { percent: 0, doneTasks: 0, totalTasks: 0 }
  let sum = 0
  let doneTasks = 0
  for (const t of tasks) {
    sum += progressOf(t).ratio
    if (t.status === 'done') doneTasks += 1
  }
  return { percent: Math.round((sum / totalTasks) * 100), doneTasks, totalTasks }
}

/**
 * Stav úlohy, ktorý vyplýva z podúloh po ich zmene. Vráti null, ak sa stav meniť nemá.
 *  – všetky podúlohy hotové → dokončená,
 *  – dokončená úloha s nehotovou podúlohou → rozpracovaná,
 *  – nezačatá úloha s prvou hotovou podúlohou → rozpracovaná.
 */
export function statusFromSubtasks(task: Task, subtasks: Subtask[]): Task['status'] | null {
  if (subtasks.length === 0) return null
  const done = subtasks.filter((s) => s.is_done).length
  if (done === subtasks.length) return task.status === 'done' ? null : 'done'
  if (task.status === 'done') return 'in_progress'
  if (task.status === 'todo' && done > 0) return 'in_progress'
  return null
}
