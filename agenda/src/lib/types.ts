export type TaskStatus = 'todo' | 'in_progress' | 'done'
export type Priority = 'low' | 'medium' | 'high'
export type ProjectStatus = 'active' | 'paused' | 'done'

export interface Company {
  id: string
  name: string
  color: string
  note: string
  created_at: string
  updated_at: string
}

export interface Project {
  id: string
  company_id: string
  name: string
  description: string
  status: ProjectStatus
  due_date: string | null
  created_at: string
  updated_at: string
}

export interface Task {
  id: string
  project_id: string
  title: string
  notes: string
  status: TaskStatus
  priority: Priority
  due_date: string | null
  completed_at: string | null
  created_at: string
  updated_at: string
}

export interface Subtask {
  id: string
  task_id: string
  title: string
  is_done: boolean
  position: number
  created_at: string
  updated_at: string
}

export interface Attachment {
  id: string
  task_id: string
  file_name: string
  storage_path: string
  mime_type: string
  size_bytes: number
  created_at: string
}

/** Všetky údaje používateľa – malé množstvo, držíme ich celé v pamäti. */
export interface Snapshot {
  companies: Company[]
  projects: Project[]
  tasks: Task[]
  subtasks: Subtask[]
  attachments: Attachment[]
}

export type TableName = keyof Snapshot

export const EMPTY_SNAPSHOT: Snapshot = {
  companies: [],
  projects: [],
  tasks: [],
  subtasks: [],
  attachments: [],
}

export const TASK_STATUS_LABEL: Record<TaskStatus, string> = {
  todo: 'Nezačatá',
  in_progress: 'Rozpracovaná',
  done: 'Dokončená',
}

export const PRIORITY_LABEL: Record<Priority, string> = {
  low: 'Nízka',
  medium: 'Stredná',
  high: 'Vysoká',
}

export const PROJECT_STATUS_LABEL: Record<ProjectStatus, string> = {
  active: 'Aktívny',
  paused: 'Pozastavený',
  done: 'Dokončený',
}

export const COMPANY_COLORS = [
  '#1f5f5b',
  '#2b5fa8',
  '#7a4bb0',
  '#b0457c',
  '#b3432f',
  '#b5791b',
  '#5d7a23',
  '#56606b',
] as const
