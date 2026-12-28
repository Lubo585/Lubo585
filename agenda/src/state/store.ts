import { MAX_FILE_BYTES, type Backend } from '../data/backend'
import { statusFromSteps } from '../lib/goals'
import { prepareImage } from '../lib/image'
import { statusFromSubtasks } from '../lib/progress'
import { createSampleData } from '../lib/seed'
import { formatBytes, newId } from '../lib/text'
import {
  type Asset,
  EMPTY_SNAPSHOT,
  normalizeSnapshot,
  type Attachment,
  type BackdropImage,
  type Company,
  type Debt,
  type DebtCost,
  type Goal,
  type GoalImage,
  type GoalStep,
  type Loan,
  type LoanPayment,
  type Priority,
  type Project,
  type Snapshot,
  type Subtask,
  type Task,
  type Thanks,
} from '../lib/types'

/** Kópie fotiek v zariadení – cieľ sa zobrazí hneď a aj bez pripojenia. */
export const IMAGE_CACHE = 'agenda-images-v1'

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
  private imageUrls = new Map<string, string>()
  private imageLoads = new Map<string, Promise<string>>()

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
    if (cached) this.emit({ data: normalizeSnapshot(cached), status: 'ready' })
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
      const data = normalizeSnapshot(await this.backend.load())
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
      const blob = await this.backend.fileBlob(attachment.storage_path)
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

  // --- ciele ---------------------------------------------------------------

  addGoal(input: Pick<Goal, 'title' | 'category' | 'year' | 'target_date' | 'why'>): Goal {
    const at = now()
    const goal: Goal = {
      id: newId(),
      ...input,
      status: 'active',
      cover_image_id: null,
      position: this.data.goals.reduce((max, g) => Math.max(max, g.position), -1) + 1,
      created_at: at,
      updated_at: at,
    }
    this.setData({ ...this.data, goals: [...this.data.goals, goal] })
    void this.persist(() => this.backend.insert('goals', [goal]))
    return goal
  }

  updateGoal(
    id: string,
    patch: Partial<Pick<Goal, 'title' | 'category' | 'year' | 'target_date' | 'why' | 'status' | 'cover_image_id'>>,
  ) {
    this.setData({
      ...this.data,
      goals: this.data.goals.map((g) => (g.id === id ? { ...g, ...patch, updated_at: now() } : g)),
    })
    void this.persist(() => this.backend.update('goals', id, patch))
  }

  toggleGoalDone(id: string) {
    const goal = this.data.goals.find((g) => g.id === id)
    if (goal) this.updateGoal(id, { status: goal.status === 'done' ? 'active' : 'done' })
  }

  deleteGoal(id: string) {
    const files = this.data.goal_images.filter((i) => i.goal_id === id).map((i) => i.storage_path)
    this.setData({
      ...this.data,
      goals: this.data.goals.filter((g) => g.id !== id),
      goal_steps: this.data.goal_steps.filter((s) => s.goal_id !== id),
      goal_images: this.data.goal_images.filter((i) => i.goal_id !== id),
    })
    for (const path of files) this.forgetImage(path)
    void this.persist(async () => {
      await this.backend.removeFiles(files)
      await this.backend.remove('goals', [id])
    })
  }

  addGoalStep(goalId: string, title: string, due_date: string | null = null) {
    const siblings = this.data.goal_steps.filter((s) => s.goal_id === goalId)
    const at = now()
    const step: GoalStep = {
      id: newId(),
      goal_id: goalId,
      title,
      is_done: false,
      due_date,
      position: siblings.reduce((max, s) => Math.max(max, s.position), -1) + 1,
      created_at: at,
      updated_at: at,
    }
    this.setData({ ...this.data, goal_steps: [...this.data.goal_steps, step] })
    void this.persist(() => this.backend.insert('goal_steps', [step]))
    this.syncGoalStatus(goalId)
  }

  updateGoalStep(id: string, patch: Partial<Pick<GoalStep, 'title' | 'due_date'>>) {
    this.setData({
      ...this.data,
      goal_steps: this.data.goal_steps.map((s) => (s.id === id ? { ...s, ...patch, updated_at: now() } : s)),
    })
    void this.persist(() => this.backend.update('goal_steps', id, patch))
  }

  toggleGoalStep(id: string) {
    const step = this.data.goal_steps.find((s) => s.id === id)
    if (!step) return
    const is_done = !step.is_done
    this.setData({
      ...this.data,
      goal_steps: this.data.goal_steps.map((s) => (s.id === id ? { ...s, is_done, updated_at: now() } : s)),
    })
    void this.persist(() => this.backend.update('goal_steps', id, { is_done }))
    this.syncGoalStatus(step.goal_id)
  }

  deleteGoalStep(id: string) {
    this.setData({ ...this.data, goal_steps: this.data.goal_steps.filter((s) => s.id !== id) })
    void this.persist(() => this.backend.remove('goal_steps', [id]))
  }

  /** Po zmene krokov upraví stav cieľa (všetko hotové → splnený a naopak). */
  private syncGoalStatus(goalId: string) {
    const goal = this.data.goals.find((g) => g.id === goalId)
    if (!goal) return
    const next = statusFromSteps(
      goal,
      this.data.goal_steps.filter((s) => s.goal_id === goalId),
    )
    if (next) this.updateGoal(goalId, { status: next })
  }

  // --- fotky cieľov --------------------------------------------------------

  /** Zmenší fotku, nahrá ju a pri prvej fotke ju nastaví ako titulnú. */
  async addGoalImage(goalId: string, file: File) {
    if (file.size > MAX_FILE_BYTES) {
      this.notify(`Fotka „${file.name}“ je príliš veľká (najviac ${formatBytes(MAX_FILE_BYTES)}).`, 'error')
      return
    }
    let prepared
    try {
      prepared = await prepareImage(file)
    } catch (err) {
      console.error(err)
      this.notify(`Súbor „${file.name}“ sa nedá načítať ako obrázok. Skúste JPG alebo PNG.`, 'error')
      return
    }
    const id = newId()
    const image: GoalImage = {
      id,
      goal_id: goalId,
      storage_path: this.backend.storagePath(goalId, id, 'foto.jpg'),
      file_name: file.name,
      mime_type: 'image/jpeg',
      size_bytes: prepared.blob.size,
      width: prepared.width,
      height: prepared.height,
      created_at: now(),
    }
    await this.persist(async () => {
      await this.backend.uploadFile(image.storage_path, prepared.blob, image.mime_type)
      try {
        await this.backend.insert('goal_images', [image])
      } catch (err) {
        await this.backend.removeFiles([image.storage_path]).catch(() => {})
        throw err
      }
      // Fotku už máme v pamäti, netreba ju sťahovať späť.
      this.imageUrls.set(image.storage_path, URL.createObjectURL(prepared.blob))
      void this.cachePut(image.storage_path, prepared.blob)
      const goal = this.data.goals.find((g) => g.id === goalId)
      if (!goal) return
      const needsCover = goal.cover_image_id === null
      this.setData({
        ...this.data,
        goal_images: [...this.data.goal_images, image],
        goals: needsCover
          ? this.data.goals.map((g) => (g.id === goalId ? { ...g, cover_image_id: id, updated_at: now() } : g))
          : this.data.goals,
      })
      if (needsCover) await this.backend.update('goals', goalId, { cover_image_id: id })
    }, `Fotku „${file.name}“ sa nepodarilo nahrať.`)
  }

  deleteGoalImage(id: string) {
    const image = this.data.goal_images.find((i) => i.id === id)
    if (!image) return
    const goal = this.data.goals.find((g) => g.id === image.goal_id)
    const wasCover = goal?.cover_image_id === id
    const nextCover = wasCover
      ? (this.data.goal_images.find((i) => i.goal_id === image.goal_id && i.id !== id)?.id ?? null)
      : undefined
    this.setData({
      ...this.data,
      goal_images: this.data.goal_images.filter((i) => i.id !== id),
      goals:
        nextCover === undefined
          ? this.data.goals
          : this.data.goals.map((g) => (g.id === image.goal_id ? { ...g, cover_image_id: nextCover, updated_at: now() } : g)),
    })
    this.forgetImage(image.storage_path)
    void this.persist(async () => {
      if (nextCover !== undefined) await this.backend.update('goals', image.goal_id, { cover_image_id: nextCover })
      await this.backend.remove('goal_images', [id])
      await this.backend.removeFiles([image.storage_path])
    })
  }

  /** Adresa fotky, ak ju už máme v pamäti – obrázok sa potom zobrazí bez bliknutia. */
  imageUrlSync(path: string): string | undefined {
    return this.imageUrls.get(path)
  }

  /** Načíta fotku (najprv z kópie v zariadení, potom zo servera) a vráti jej lokálnu adresu. */
  imageUrl(path: string): Promise<string> {
    const ready = this.imageUrls.get(path)
    if (ready) return Promise.resolve(ready)
    let load = this.imageLoads.get(path)
    if (!load) {
      load = (async () => {
        const blob = (await this.cacheGet(path)) ?? (await this.fetchAndCache(path))
        const url = URL.createObjectURL(blob)
        this.imageUrls.set(path, url)
        return url
      })()
      this.imageLoads.set(path, load)
      void load.catch(() => {}).finally(() => this.imageLoads.delete(path))
    }
    return load
  }

  private async fetchAndCache(path: string): Promise<Blob> {
    const blob = await this.backend.fileBlob(path)
    void this.cachePut(path, blob)
    return blob
  }

  // V ukážkovom režime sú súbory už v prehliadači (IndexedDB), ďalšiu kópiu netreba.
  private get imageCacheOn() {
    return this.backend.mode === 'cloud' && typeof caches !== 'undefined'
  }

  private cacheKey(path: string) {
    return new Request(`${location.origin}/__agenda-image/${path}`)
  }

  private async cacheGet(path: string): Promise<Blob | undefined> {
    if (!this.imageCacheOn) return undefined
    try {
      const cache = await caches.open(IMAGE_CACHE)
      const hit = await cache.match(this.cacheKey(path))
      return hit ? await hit.blob() : undefined
    } catch {
      return undefined
    }
  }

  private async cachePut(path: string, blob: Blob) {
    if (!this.imageCacheOn) return
    try {
      const cache = await caches.open(IMAGE_CACHE)
      await cache.put(this.cacheKey(path), new Response(blob, { headers: { 'Content-Type': blob.type || 'image/jpeg' } }))
    } catch {
      // Plné úložisko nesmie prekážať – fotka sa nabudúce stiahne zo servera.
    }
  }

  private forgetImage(path: string) {
    const url = this.imageUrls.get(path)
    if (url) {
      // Obrázok môže byť ešte chvíľu na obrazovke (animácia zmiznutia), adresu uvoľníme neskôr.
      setTimeout(() => URL.revokeObjectURL(url), 10_000)
      this.imageUrls.delete(path)
    }
    if (this.imageCacheOn) {
      void caches
        .open(IMAGE_CACHE)
        .then((cache) => cache.delete(this.cacheKey(path)))
        .catch(() => {})
    }
  }

  // --- koláž na pozadí ----------------------------------------------------

  /** Zmenší fotku na veľkosť vhodnú do pozadia a pridá ju do koláže. */
  async addBackdropImage(file: File) {
    if (file.size > MAX_FILE_BYTES) {
      this.notify(`Fotka „${file.name}“ je príliš veľká (najviac ${formatBytes(MAX_FILE_BYTES)}).`, 'error')
      return
    }
    let prepared
    try {
      // Fotky v pozadí sú stlmené a malé, preto stačí menší rozmer – koláž sa načíta rýchlo aj na mobilných dátach.
      prepared = await prepareImage(file, { maxEdge: 1100, quality: 0.8 })
    } catch (err) {
      console.error(err)
      this.notify(`Súbor „${file.name}“ sa nedá načítať ako obrázok. Skúste JPG alebo PNG.`, 'error')
      return
    }
    const id = newId()
    const image: BackdropImage = {
      id,
      storage_path: this.backend.storagePath('pozadie', id, 'foto.jpg'),
      file_name: file.name,
      mime_type: 'image/jpeg',
      size_bytes: prepared.blob.size,
      width: prepared.width,
      height: prepared.height,
      position: this.data.backdrop_images.reduce((max, i) => Math.max(max, i.position), -1) + 1,
      created_at: now(),
    }
    await this.persist(async () => {
      await this.backend.uploadFile(image.storage_path, prepared.blob, image.mime_type)
      try {
        await this.backend.insert('backdrop_images', [image])
      } catch (err) {
        await this.backend.removeFiles([image.storage_path]).catch(() => {})
        throw err
      }
      this.imageUrls.set(image.storage_path, URL.createObjectURL(prepared.blob))
      void this.cachePut(image.storage_path, prepared.blob)
      this.setData({ ...this.data, backdrop_images: [...this.data.backdrop_images, image] })
    }, `Fotku „${file.name}“ sa nepodarilo nahrať.`)
  }

  deleteBackdropImages(ids: string[]) {
    const gone = new Set(ids)
    const images = this.data.backdrop_images.filter((i) => gone.has(i.id))
    if (images.length === 0) return
    const paths = images.map((i) => i.storage_path)
    this.setData({ ...this.data, backdrop_images: this.data.backdrop_images.filter((i) => !gone.has(i.id)) })
    for (const path of paths) this.forgetImage(path)
    void this.persist(async () => {
      await this.backend.remove('backdrop_images', images.map((i) => i.id))
      await this.backend.removeFiles(paths)
    })
  }

  // --- poďakovania ---------------------------------------------------------

  addThanks(input: Pick<Thanks, 'person' | 'reason' | 'happened_on' | 'message' | 'sent_on'>): Thanks {
    const at = now()
    const thanks: Thanks = { id: newId(), ...input, created_at: at, updated_at: at }
    this.setData({ ...this.data, thanks: [...this.data.thanks, thanks] })
    void this.persist(() => this.backend.insert('thanks', [thanks]))
    return thanks
  }

  updateThanks(id: string, patch: Partial<Pick<Thanks, 'person' | 'reason' | 'happened_on' | 'message' | 'sent_on'>>) {
    this.setData({
      ...this.data,
      thanks: this.data.thanks.map((t) => (t.id === id ? { ...t, ...patch, updated_at: now() } : t)),
    })
    void this.persist(() => this.backend.update('thanks', id, patch))
  }

  deleteThanks(id: string) {
    this.setData({ ...this.data, thanks: this.data.thanks.filter((t) => t.id !== id) })
    void this.persist(() => this.backend.remove('thanks', [id]))
  }

  // --- dlžníci -------------------------------------------------------------

  addDebt(input: Pick<Debt, 'debtor' | 'kind' | 'reason' | 'amount' | 'due_date' | 'interest_rate' | 'note'>): Debt {
    const at = now()
    const debt: Debt = { id: newId(), ...input, paid_on: null, created_at: at, updated_at: at }
    this.setData({ ...this.data, debts: [...this.data.debts, debt] })
    void this.persist(() => this.backend.insert('debts', [debt]))
    return debt
  }

  updateDebt(
    id: string,
    patch: Partial<Pick<Debt, 'debtor' | 'kind' | 'reason' | 'amount' | 'due_date' | 'interest_rate' | 'note' | 'paid_on'>>,
  ) {
    this.setData({
      ...this.data,
      debts: this.data.debts.map((d) => (d.id === id ? { ...d, ...patch, updated_at: now() } : d)),
    })
    void this.persist(() => this.backend.update('debts', id, patch))
  }

  deleteDebt(id: string) {
    this.setData({
      ...this.data,
      debts: this.data.debts.filter((d) => d.id !== id),
      debt_costs: this.data.debt_costs.filter((c) => c.debt_id !== id),
    })
    void this.persist(() => this.backend.remove('debts', [id]))
  }

  addDebtCost(debtId: string, input: Pick<DebtCost, 'title' | 'amount' | 'incurred_on'>) {
    const cost: DebtCost = { id: newId(), debt_id: debtId, ...input, created_at: now() }
    this.setData({ ...this.data, debt_costs: [...this.data.debt_costs, cost] })
    void this.persist(() => this.backend.insert('debt_costs', [cost]))
  }

  deleteDebtCost(id: string) {
    this.setData({ ...this.data, debt_costs: this.data.debt_costs.filter((c) => c.id !== id) })
    void this.persist(() => this.backend.remove('debt_costs', [id]))
  }

  // --- úvery ---------------------------------------------------------------

  /** Založí úver a rovno k nemu uloží splátkový kalendár. */
  addLoan(
    input: Pick<Loan, 'name' | 'counterparty' | 'direction' | 'category' | 'principal' | 'interest_rate' | 'note'>,
    schedule: Pick<LoanPayment, 'due_date' | 'amount'>[] = [],
  ): Loan {
    const at = now()
    const loan: Loan = { id: newId(), ...input, created_at: at, updated_at: at }
    const payments = schedule.map((row) => this.newLoanPayment(loan.id, row))
    this.setData({
      ...this.data,
      loans: [...this.data.loans, loan],
      loan_payments: [...this.data.loan_payments, ...payments],
    })
    void this.persist(async () => {
      await this.backend.insert('loans', [loan])
      await this.backend.insert('loan_payments', payments)
    })
    return loan
  }

  updateLoan(id: string, patch: Partial<Pick<Loan, 'name' | 'counterparty' | 'direction' | 'category' | 'principal' | 'interest_rate' | 'note'>>) {
    this.setData({
      ...this.data,
      loans: this.data.loans.map((l) => (l.id === id ? { ...l, ...patch, updated_at: now() } : l)),
    })
    void this.persist(() => this.backend.update('loans', id, patch))
  }

  deleteLoan(id: string) {
    this.setData({
      ...this.data,
      loans: this.data.loans.filter((l) => l.id !== id),
      loan_payments: this.data.loan_payments.filter((p) => p.loan_id !== id),
    })
    void this.persist(() => this.backend.remove('loans', [id]))
  }

  private newLoanPayment(loanId: string, row: Pick<LoanPayment, 'due_date' | 'amount'>): LoanPayment {
    return { id: newId(), loan_id: loanId, due_date: row.due_date, amount: row.amount, paid_on: null, created_at: now() }
  }

  addLoanPayments(loanId: string, rows: Pick<LoanPayment, 'due_date' | 'amount'>[]) {
    if (rows.length === 0) return
    const payments = rows.map((row) => this.newLoanPayment(loanId, row))
    this.setData({ ...this.data, loan_payments: [...this.data.loan_payments, ...payments] })
    void this.persist(() => this.backend.insert('loan_payments', payments))
  }

  updateLoanPayment(id: string, patch: Partial<Pick<LoanPayment, 'due_date' | 'amount' | 'paid_on'>>) {
    this.setData({
      ...this.data,
      loan_payments: this.data.loan_payments.map((p) => (p.id === id ? { ...p, ...patch } : p)),
    })
    void this.persist(() => this.backend.update('loan_payments', id, patch))
  }

  deleteLoanPayments(ids: string[]) {
    if (ids.length === 0) return
    const gone = new Set(ids)
    this.setData({ ...this.data, loan_payments: this.data.loan_payments.filter((p) => !gone.has(p.id)) })
    void this.persist(() => this.backend.remove('loan_payments', ids))
  }

  // --- hromadné operácie ---------------------------------------------------

  // --- majetok -------------------------------------------------------------

  addAsset(input: Pick<Asset, 'name' | 'category' | 'owner' | 'quantity' | 'value' | 'note'>): Asset {
    const at = now()
    const asset: Asset = { id: newId(), ...input, created_at: at, updated_at: at }
    this.setData({ ...this.data, assets: [...this.data.assets, asset] })
    void this.persist(() => this.backend.insert('assets', [asset]))
    return asset
  }

  updateAsset(id: string, patch: Partial<Pick<Asset, 'name' | 'category' | 'owner' | 'quantity' | 'value' | 'note'>>) {
    this.setData({
      ...this.data,
      assets: this.data.assets.map((a) => (a.id === id ? { ...a, ...patch, updated_at: now() } : a)),
    })
    void this.persist(() => this.backend.update('assets', id, patch))
  }

  deleteAsset(id: string) {
    this.setData({ ...this.data, assets: this.data.assets.filter((a) => a.id !== id) })
    void this.persist(() => this.backend.remove('assets', [id]))
  }

  /** Pridá ukážkové firmy, projekty, úlohy a ciele k existujúcim údajom. */
  loadSampleData() {
    const sample = createSampleData()
    this.setData({
      ...this.data,
      companies: [...this.data.companies, ...sample.companies],
      projects: [...this.data.projects, ...sample.projects],
      tasks: [...this.data.tasks, ...sample.tasks],
      subtasks: [...this.data.subtasks, ...sample.subtasks],
      goals: [...this.data.goals, ...sample.goals],
      goal_steps: [...this.data.goal_steps, ...sample.goal_steps],
      thanks: [...this.data.thanks, ...sample.thanks],
      debts: [...this.data.debts, ...sample.debts],
      debt_costs: [...this.data.debt_costs, ...sample.debt_costs],
      loans: [...this.data.loans, ...sample.loans],
      loan_payments: [...this.data.loan_payments, ...sample.loan_payments],
      assets: [...this.data.assets, ...sample.assets],
    })
    return this.persist(async () => {
      await this.backend.insert('companies', sample.companies)
      await this.backend.insert('projects', sample.projects)
      await this.backend.insert('tasks', sample.tasks)
      await this.backend.insert('subtasks', sample.subtasks)
      await this.backend.insert('goals', sample.goals)
      await this.backend.insert('goal_steps', sample.goal_steps)
      await this.backend.insert('thanks', sample.thanks)
      await this.backend.insert('debts', sample.debts)
      await this.backend.insert('debt_costs', sample.debt_costs)
      await this.backend.insert('loans', sample.loans)
      await this.backend.insert('loan_payments', sample.loan_payments)
      await this.backend.insert('assets', sample.assets)
    }, 'Ukážkové dáta sa nepodarilo uložiť.')
  }

  /** Zmaže všetky firmy, ciele, poďakovania, dlžníkov, úvery a majetok vrátane príloh a fotiek. Koláž na pozadí zostáva. */
  clearAll() {
    const images = this.data.goal_images.map((i) => i.storage_path)
    const files = [...this.data.attachments.map((a) => a.storage_path), ...images]
    const companyIds = this.data.companies.map((c) => c.id)
    const goalIds = this.data.goals.map((g) => g.id)
    const thanksIds = this.data.thanks.map((t) => t.id)
    const debtIds = this.data.debts.map((d) => d.id)
    const loanIds = this.data.loans.map((l) => l.id)
    const assetIds = this.data.assets.map((a) => a.id)
    this.setData({ ...EMPTY_SNAPSHOT, backdrop_images: this.data.backdrop_images })
    for (const path of images) this.forgetImage(path)
    return this.persist(async () => {
      await this.backend.removeFiles(files)
      await this.backend.remove('companies', companyIds)
      await this.backend.remove('goals', goalIds)
      await this.backend.remove('thanks', thanksIds)
      await this.backend.remove('debts', debtIds)
      await this.backend.remove('loans', loanIds)
      await this.backend.remove('assets', assetIds)
    }, 'Údaje sa nepodarilo vymazať.')
  }

  exportJson(): string {
    return JSON.stringify({ exported_at: now(), ...this.data }, null, 2)
  }
}
