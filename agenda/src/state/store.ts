import { MAX_FILE_BYTES, type Backend } from '../data/backend'
import { statusFromSubtasks } from '../lib/progress'
import { createSampleData } from '../lib/seed'
import { formatBytes, newId } from '../lib/text'
import {
  EMPTY_SNAPSHOT,
  type Attachment,
  type Company,
  type Priority,
  type Project,
  type Snapshot,
  type Subtask,
  type Task,
} from '../lib/types'

export interface StoreView {
  data: Snapshot
  status: 'loading' | 'ready' | 'error'
  /** Posledné načítanie zo servera zlyhalo – zobrazujú sa údaje uložené v zariadení. */
  offline: boolean
}

type Notify = (message: string, kind?: 'info' | 'error') => void

const now = () => new Date().toISOString()

/**
 * Jediný zdroj pravdy pre údaje v aplikácii.
 * Každá zmena sa prejaví okamžite v pamäti (optimisticky) a potom sa odošle do úložiska.
 * Ak zápis zlyhá, používateľ dostane hlásenie a stav sa znova načíta zo servera.
 */
export class DataStore {
  private view: StoreView = { data: EMPTY_SNAPSHOT, status: 'loading', offline: false }
  private listeners = new Set<() => void>()
  private pending = 0
  private reloadQueued = false
  private reloadTimer: ReturnType<typeof setTimeout> | undefined
  private unsubscribe: (() => void) | undefined
  private queue: Promise<void> = Promise.resolve()

  constructor(
    readonly backend: Backend,
    private notify: Notify,
  ) {}

  // --- napojenie na React (useSyncExternalStore) ---------------------------

  subscribe = (listener: () => void) => {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }

  getView = () => this.view

  private emit(next: Partial<StoreView>) {
    this.view = { ...this.view, ...next }
    for (const l of this.listeners) l()
  }

  private get data() {
    return this.view.data
  }

  private setData(data: Snapshot) {
    this.backend.writeCache(data)
    this.emit({ data })
  }

  // --- načítanie a synchronizácia ------------------------------------------

  start() {
    const cached = this.backend.readCache()
    if (cached) this.emit({ data: cached, status: 'ready' })
    void this.reload()

    this.unsubscribe = this.backend.subscribe(() => this.scheduleReload())
    document.addEventListener('visibilitychange', this.onVisible)
    window.addEventListener('online', this.onVisible)
  }

  stop() {
    this.unsubscribe?.()
    clearTimeout(this.reloadTimer)
    document.removeEventListener('visibilitychange', this.onVisible)
    window.removeEventListener('online', this.onVisible)
  }

  private onVisible = () => {
    if (document.visibilityState === 'visible') this.scheduleReload()
  }

  /** Viac zmien krátko po sebe (napr. z druhého zariadenia) spojí do jedného načítania. */
  private scheduleReload() {
    clearTimeout(this.reloadTimer)
    this.reloadTimer = setTimeout(() => void this.reload(), 400)
  }

  async reload() {
    // Počas neodoslaných zápisov by čerstvé dáta zo servera prepísali optimistický stav.
    if (this.pending > 0) {
      this.reloadQueued = true
      return
    }
    try {
      const data = await this.backend.load()
      if (this.pending > 0) {
        this.reloadQueued = true
        return
      }
      this.backend.writeCache(data)
      this.emit({ data, status: 'ready', offline: false })
    } catch {
      if (this.view.status === 'loading') this.emit({ status: 'error' })
      else this.emit({ offline: true })
    }
  }

  /** Zápisy idú za sebou v poradí, v akom vznikli (dôležité pre cudzie kľúče). */
  private persist(op: () => Promise<void>, failMessage = 'Zmenu sa nepodarilo uložiť. Skontrolujte pripojenie.') {
    this.pending += 1
    const run = async () => {
      try {
        await op()
      } catch (err) {
        console.error(err)
        this.notify(failMessage, 'error')
        this.reloadQueued = true
      } finally {
        this.pending -= 1
        if (this.pending === 0 && this.reloadQueued) {
          this.reloadQueued = false
          void this.reload()
        }
      }
    }
    this.queue = this.queue.then(run)
    return this.queue
  }

  // --- firmy ---------------------------------------------------------------

  addCompany(input: Pick<Company, 'name' | 'color' | 'note'>): Company {
    const at = now()
    const company: Company = { id: newId(), ...input, created_at: at, updated_at: at }
    this.setData({ ...this.data, companies: [...this.data.companies, company] })
    void this.persist(() => this.backend.insert('companies', [company]))
    return company
  }

  updateCompany(id: string, patch: Partial<Pick<Company, 'name' | 'color' | 'note'>>) {
    this.setData({
      ...this.data,
      companies: this.data.companies.map((c) => (c.id === id ? { ...c, ...patch, updated_at: now() } : c)),
    })
    void this.persist(() => this.backend.update('companies', id, patch))
  }

  deleteCompany(id: string) {
    const projectIds = new Set(this.data.projects.filter((p) => p.company_id === id).map((p) => p.id))
    const taskIds = new Set(this.data.tasks.filter((t) => projectIds.has(t.project_id)).map((t) => t.id))
    const files = this.dropTasks(taskIds)
    this.setData({
      ...this.data,
      companies: this.data.companies.filter((c) => c.id !== id),
      projects: this.data.projects.filter((p) => !projectIds.has(p.id)),
    })
    void this.persist(async () => {
      await this.backend.removeFiles(files)
      await this.backend.remove('companies', [id])
    })
  }

  // --- projekty ------------------------------------------------------------

  addProject(input: Pick<Project, 'company_id' | 'name' | 'description' | 'status' | 'due_date'>): Project {
    const at = now()
    const project: Project = { id: newId(), ...input, created_at: at, updated_at: at }
    this.setData({ ...this.data, projects: [...this.data.projects, project] })
    void this.persist(() => this.backend.insert('projects', [project]))
    return project
  }

  updateProject(
    id: string,
    patch: Partial<Pick<Project, 'company_id' | 'name' | 'description' | 'status' | 'due_date'>>,
  ) {
    this.setData({
      ...this.data,
      projects: this.data.projects.map((p) => (p.id === id ? { ...p, ...patch, updated_at: now() } : p)),
    })
    void this.persist(() => this.backend.update('projects', id, patch))
  }

  deleteProject(id: string) {
    const taskIds = new Set(this.data.tasks.filter((t) => t.project_id === id).map((t) => t.id))
    const files = this.dropTasks(taskIds)
    this.setData({ ...this.data, projects: this.data.projects.filter((p) => p.id !== id) })
    void this.persist(async () => {
      await this.backend.removeFiles(files)
      await this.backend.remove('projects', [id])
    })
  }

  // --- úlohy ---------------------------------------------------------------

  addTask(input: { project_id: string; title: string; priority?: Priority; due_date?: string | null; notes?: string }): Task {
    const at = now()
    const task: Task = {
      id: newId(),
      project_id: input.project_id,
      title: input.title,
      notes: input.notes ?? '',
      status: 'todo',
      priority: input.priority ?? 'medium',
      due_date: input.due_date ?? null,
      completed_at: null,
      created_at: at,
      updated_at: at,
    }
    this.setData({ ...this.data, tasks: [...this.data.tasks, task] })
    void this.persist(() => this.backend.insert('tasks', [task]))
    return task
  }

  updateTask(
    id: string,
    patch: Partial<Pick<Task, 'project_id' | 'title' | 'notes' | 'status' | 'priority' | 'due_date'>>,
  ) {
    const current = this.data.tasks.find((t) => t.id === id)
    if (!current) return
    const full: Partial<Task> = { ...patch }
    if (patch.status && patch.status !== current.status) {
      full.completed_at = patch.status === 'done' ? now() : null
    }
    this.setData({
      ...this.data,
      tasks: this.data.tasks.map((t) => (t.id === id ? { ...t, ...full, updated_at: now() } : t)),
    })
    void this.persist(() => this.backend.update('tasks', id, full))
  }

  /** Jednoduché odškrtnutie úlohy. Pri znovuotvorení sa stav odvodí z podúloh. */
  toggleTaskDone(id: string) {
    const task = this.data.tasks.find((t) => t.id === id)
    if (!task) return
    if (task.status !== 'done') {
      this.updateTask(id, { status: 'done' })
      return
    }
    const anyDone = this.data.subtasks.some((s) => s.task_id === id && s.is_done)
    this.updateTask(id, { status: anyDone ? 'in_progress' : 'todo' })
  }

  deleteTask(id: string) {
    const files = this.dropTasks(new Set([id]))
    void this.persist(async () => {
      await this.backend.removeFiles(files)
      await this.backend.remove('tasks', [id])
    })
  }

  /** Odstráni úlohy s podúlohami a prílohami z pamäte; vráti cesty súborov na zmazanie. */
  private dropTasks(taskIds: Set<string>): string[] {
    const files = this.data.attachments.filter((a) => taskIds.has(a.task_id)).map((a) => a.storage_path)
    this.setData({
      ...this.data,
      tasks: this.data.tasks.filter((t) => !taskIds.has(t.id)),
      subtasks: this.data.subtasks.filter((s) => !taskIds.has(s.task_id)),
      attachments: this.data.attachments.filter((a) => !taskIds.has(a.task_id)),
    })
    return files
  }

  // --- podúlohy ------------------------------------------------------------

  addSubtask(taskId: string, title: string) {
    const siblings = this.data.subtasks.filter((s) => s.task_id === taskId)
    const at = now()
    const subtask: Subtask = {
      id: newId(),
      task_id: taskId,
      title,
      is_done: false,
      position: siblings.reduce((max, s) => Math.max(max, s.position), -1) + 1,
      created_at: at,
      updated_at: at,
    }
    this.setData({ ...this.data, subtasks: [...this.data.subtasks, subtask] })
    void this.persist(() => this.backend.insert('subtasks', [subtask]))
    this.syncTaskStatus(taskId)
  }

  renameSubtask(id: string, title: string) {
    this.setData({
      ...this.data,
      subtasks: this.data.subtasks.map((s) => (s.id === id ? { ...s, title, updated_at: now() } : s)),
    })
    void this.persist(() => this.backend.update('subtasks', id, { title }))
  }

  toggleSubtask(id: string) {
    const subtask = this.data.subtasks.find((s) => s.id === id)
    if (!subtask) return
    const is_done = !subtask.is_done
    this.setData({
      ...this.data,
      subtasks: this.data.subtasks.map((s) => (s.id === id ? { ...s, is_done, updated_at: now() } : s)),
    })
    void this.persist(() => this.backend.update('subtasks', id, { is_done }))
    this.syncTaskStatus(subtask.task_id)
  }

  deleteSubtask(id: string) {
    this.setData({ ...this.data, subtasks: this.data.subtasks.filter((s) => s.id !== id) })
    void this.persist(() => this.backend.remove('subtasks', [id]))
  }

  /** Po zmene podúloh upraví stav úlohy (všetko hotové → dokončená a pod.). */
  private syncTaskStatus(taskId: string) {
    const task = this.data.tasks.find((t) => t.id === taskId)
    if (!task) return
    const next = statusFromSubtasks(
      task,
      this.data.subtasks.filter((s) => s.task_id === taskId),
    )
    if (next) this.updateTask(taskId, { status: next })
  }

  // --- prílohy -------------------------------------------------------------

  async addAttachment(taskId: string, file: File) {
    if (file.size > MAX_FILE_BYTES) {
      this.notify(`Súbor „${file.name}“ je príliš veľký (najviac ${formatBytes(MAX_FILE_BYTES)}).`, 'error')
      return
    }
    const id = newId()
    const mime = file.type || 'application/octet-stream'
    const attachment: Attachment = {
      id,
      task_id: taskId,
      file_name: file.name,
      storage_path: this.backend.storagePath(taskId, id, file.name),
      mime_type: mime,
      size_bytes: file.size,
      created_at: now(),
    }
    // Príloha sa v zozname objaví až po úspešnom nahratí, aby neodkazovala na neexistujúci súbor.
    await this.persist(async () => {
      await this.backend.uploadFile(attachment.storage_path, file, mime)
      try {
        await this.backend.insert('attachments', [attachment])
      } catch (err) {
        await this.backend.removeFiles([attachment.storage_path]).catch(() => {})
        throw err
      }
      this.setData({ ...this.data, attachments: [...this.data.attachments, attachment] })
    }, `Prílohu „${file.name}“ sa nepodarilo nahrať.`)
  }

  deleteAttachment(id: string) {
    const attachment = this.data.attachments.find((a) => a.id === id)
    if (!attachment) return
    this.setData({ ...this.data, attachments: this.data.attachments.filter((a) => a.id !== id) })
    void this.persist(async () => {
      await this.backend.remove('attachments', [id])
      await this.backend.removeFiles([attachment.storage_path])
    })
  }

  async openAttachment(attachment: Attachment) {
    try {
      const blob = await this.backend.fileBlob(attachment)
      // Lokálna adresa súboru – prehliadač ho uloží pod pôvodným názvom vrátane diakritiky.
      const url = URL.createObjectURL(new Blob([blob], { type: attachment.mime_type }))
      const link = document.createElement('a')
      link.href = url
      link.download = attachment.file_name
      document.body.appendChild(link)
      link.click()
      link.remove()
      setTimeout(() => URL.revokeObjectURL(url), 60_000)
    } catch (err) {
      console.error(err)
      this.notify('Prílohu sa nepodarilo otvoriť.', 'error')
    }
  }

  // --- hromadné operácie ---------------------------------------------------

  /** Pridá ukážkové firmy, projekty a úlohy k existujúcim údajom. */
  loadSampleData() {
    const sample = createSampleData()
    this.setData({
      companies: [...this.data.companies, ...sample.companies],
      projects: [...this.data.projects, ...sample.projects],
      tasks: [...this.data.tasks, ...sample.tasks],
      subtasks: [...this.data.subtasks, ...sample.subtasks],
      attachments: this.data.attachments,
    })
    return this.persist(async () => {
      await this.backend.insert('companies', sample.companies)
      await this.backend.insert('projects', sample.projects)
      await this.backend.insert('tasks', sample.tasks)
      await this.backend.insert('subtasks', sample.subtasks)
    }, 'Ukážkové dáta sa nepodarilo uložiť.')
  }

  /** Zmaže všetky firmy vrátane projektov, úloh a príloh. */
  clearAll() {
    const files = this.data.attachments.map((a) => a.storage_path)
    const companyIds = this.data.companies.map((c) => c.id)
    this.setData({ ...EMPTY_SNAPSHOT })
    return this.persist(async () => {
      await this.backend.removeFiles(files)
      await this.backend.remove('companies', companyIds)
    }, 'Údaje sa nepodarilo vymazať.')
  }

  exportJson(): string {
    return JSON.stringify({ exported_at: now(), ...this.data }, null, 2)
  }
}
