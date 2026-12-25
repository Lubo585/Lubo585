import { projectProgress, taskProgress, type ProjectProgress, type TaskProgress } from './progress'
import type { Attachment, Company, Project, Snapshot, Subtask, Task } from './types'

/** Vyhľadávacie mapy a vypočítané percentá nad aktuálnymi údajmi. */
export interface DataIndex {
  companyById: Map<string, Company>
  projectById: Map<string, Project>
  taskById: Map<string, Task>
  projectsByCompany: Map<string, Project[]>
  tasksByProject: Map<string, Task[]>
  subtasksByTask: Map<string, Subtask[]>
  attachmentsByTask: Map<string, Attachment[]>
  taskProgress: Map<string, TaskProgress>
  projectProgress: Map<string, ProjectProgress>
}

function groupBy<T>(items: T[], key: (item: T) => string): Map<string, T[]> {
  const map = new Map<string, T[]>()
  for (const item of items) {
    const k = key(item)
    const list = map.get(k)
    if (list) list.push(item)
    else map.set(k, [item])
  }
  return map
}

const NO_SUBTASKS: Subtask[] = []
const NO_TASKS: Task[] = []

export function buildIndex(data: Snapshot): DataIndex {
  const subtasksByTask = groupBy(data.subtasks, (s) => s.task_id)
  for (const list of subtasksByTask.values()) {
    list.sort((a, b) => a.position - b.position || a.created_at.localeCompare(b.created_at))
  }
  const tasksByProject = groupBy(data.tasks, (t) => t.project_id)

  const taskProgressMap = new Map<string, TaskProgress>()
  for (const t of data.tasks) {
    taskProgressMap.set(t.id, taskProgress(t, subtasksByTask.get(t.id) ?? NO_SUBTASKS))
  }
  const projectProgressMap = new Map<string, ProjectProgress>()
  for (const p of data.projects) {
    projectProgressMap.set(
      p.id,
      projectProgress(tasksByProject.get(p.id) ?? NO_TASKS, (t) => taskProgressMap.get(t.id)!),
    )
  }

  return {
    companyById: new Map(data.companies.map((c) => [c.id, c])),
    projectById: new Map(data.projects.map((p) => [p.id, p])),
    taskById: new Map(data.tasks.map((t) => [t.id, t])),
    projectsByCompany: groupBy(data.projects, (p) => p.company_id),
    tasksByProject,
    subtasksByTask,
    attachmentsByTask: groupBy(data.attachments, (a) => a.task_id),
    taskProgress: taskProgressMap,
    projectProgress: projectProgressMap,
  }
}

/** Priemerné percento viacerých projektov (napr. za firmu). */
export function averagePercent(values: number[]): number {
  if (values.length === 0) return 0
  return Math.round(values.reduce((a, b) => a + b, 0) / values.length)
}
