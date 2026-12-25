import { addDays, dueBucket, endOfMonth, type DueBucket } from './dates'
import type { DataIndex } from './derive'
import { normalize } from './text'
import type { Priority, Task, TaskStatus } from './types'

export type StatusFilter = 'open' | 'all' | TaskStatus
export type DueFilter = 'all' | 'overdue' | 'today' | 'week' | 'month' | 'none'
export type PriorityFilter = 'all' | Priority

export interface TaskFilters {
  query: string
  companyId: string
  status: StatusFilter
  due: DueFilter
  priority: PriorityFilter
}

export const DEFAULT_FILTERS: TaskFilters = {
  query: '',
  companyId: '',
  status: 'open',
  due: 'all',
  priority: 'all',
}

const STATUS_VALUES: StatusFilter[] = ['open', 'all', 'todo', 'in_progress', 'done']
const DUE_VALUES: DueFilter[] = ['all', 'overdue', 'today', 'week', 'month', 'none']
const PRIORITY_VALUES: PriorityFilter[] = ['all', 'low', 'medium', 'high']

function oneOf<T extends string>(value: string | null, allowed: T[], fallback: T): T {
  return allowed.includes(value as T) ? (value as T) : fallback
}

// Filtre žijú v adrese (#/ulohy?stav=…), takže sa dajú uložiť do záložky a funguje tlačidlo späť.
export function filtersFromParams(params: URLSearchParams): TaskFilters {
  return {
    query: params.get('q') ?? '',
    companyId: params.get('firma') ?? '',
    status: oneOf(params.get('stav'), STATUS_VALUES, DEFAULT_FILTERS.status),
    due: oneOf(params.get('termin'), DUE_VALUES, DEFAULT_FILTERS.due),
    priority: oneOf(params.get('priorita'), PRIORITY_VALUES, DEFAULT_FILTERS.priority),
  }
}

export function filtersToParams(f: TaskFilters, base?: URLSearchParams): URLSearchParams {
  const params = new URLSearchParams(base)
  const set = (key: string, value: string, fallback: string) => {
    if (value && value !== fallback) params.set(key, value)
    else params.delete(key)
  }
  set('q', f.query, '')
  set('firma', f.companyId, '')
  set('stav', f.status, DEFAULT_FILTERS.status)
  set('termin', f.due, DEFAULT_FILTERS.due)
  set('priorita', f.priority, DEFAULT_FILTERS.priority)
  return params
}

export function activeFilterCount(f: TaskFilters): number {
  let n = 0
  if (f.query.trim()) n += 1
  if (f.companyId) n += 1
  if (f.status !== DEFAULT_FILTERS.status) n += 1
  if (f.due !== DEFAULT_FILTERS.due) n += 1
  if (f.priority !== DEFAULT_FILTERS.priority) n += 1
  return n
}

function matchesDue(task: Task, due: DueFilter, today: string): boolean {
  switch (due) {
    case 'all':
      return true
    case 'none':
      return task.due_date === null
    case 'overdue':
      return task.status !== 'done' && task.due_date !== null && task.due_date < today
    case 'today':
      return task.due_date === today
    case 'week':
      return task.due_date !== null && task.due_date >= today && task.due_date <= addDays(today, 7)
    case 'month':
      return task.due_date !== null && task.due_date >= today && task.due_date <= endOfMonth(today)
  }
}

export function filterTasks(tasks: Task[], index: DataIndex, f: TaskFilters, today: string): Task[] {
  const words = normalize(f.query).split(/\s+/).filter(Boolean)
  return tasks.filter((task) => {
    if (f.status === 'open' ? task.status === 'done' : f.status !== 'all' && task.status !== f.status) {
      return false
    }
    if (f.priority !== 'all' && task.priority !== f.priority) return false
    if (!matchesDue(task, f.due, today)) return false

    const project = index.projectById.get(task.project_id)
    if (f.companyId && project?.company_id !== f.companyId) return false

    if (words.length > 0) {
      const company = project ? index.companyById.get(project.company_id) : undefined
      const subtasks = index.subtasksByTask.get(task.id) ?? []
      const haystack = normalize(
        [task.title, task.notes, project?.name, company?.name, ...subtasks.map((s) => s.title)]
          .filter(Boolean)
          .join(' \n '),
      )
      if (!words.every((w) => haystack.includes(w))) return false
    }
    return true
  })
}

const PRIORITY_RANK: Record<Priority, number> = { high: 0, medium: 1, low: 2 }

/** Najprv najbližší termín, potom vyššia priorita, potom staršia úloha. */
export function compareTasks(a: Task, b: Task): number {
  if (a.due_date !== b.due_date) {
    if (a.due_date === null) return 1
    if (b.due_date === null) return -1
    return a.due_date < b.due_date ? -1 : 1
  }
  if (a.priority !== b.priority) return PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority]
  return a.created_at.localeCompare(b.created_at)
}

export type TaskGroupKey = DueBucket | 'done'

export const TASK_GROUP_LABEL: Record<TaskGroupKey, string> = {
  overdue: 'Po termíne',
  today: 'Dnes',
  soon: 'Najbližších 7 dní',
  later: 'Neskôr',
  none: 'Bez termínu',
  done: 'Dokončené',
}

const GROUP_ORDER: TaskGroupKey[] = ['overdue', 'today', 'soon', 'later', 'none', 'done']

export interface TaskGroup {
  key: TaskGroupKey
  label: string
  tasks: Task[]
}

export function groupTasks(tasks: Task[], today: string): TaskGroup[] {
  const buckets = new Map<TaskGroupKey, Task[]>()
  for (const task of tasks) {
    const key: TaskGroupKey = task.status === 'done' ? 'done' : dueBucket(task.due_date, today)
    const list = buckets.get(key)
    if (list) list.push(task)
    else buckets.set(key, [task])
  }
  return GROUP_ORDER.filter((key) => buckets.has(key)).map((key) => {
    const list = buckets.get(key)!
    if (key === 'done') {
      list.sort((a, b) => (b.completed_at ?? b.updated_at).localeCompare(a.completed_at ?? a.updated_at))
    } else {
      list.sort(compareTasks)
    }
    return { key, label: TASK_GROUP_LABEL[key], tasks: list }
  })
}
