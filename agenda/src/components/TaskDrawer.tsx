import { Download, FileText, LoaderCircle, Paperclip, Plus, Trash2, X } from 'lucide-react'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { MAX_FILE_BYTES } from '../data/backend'
import { formatDateTime } from '../lib/dates'
import { countLabel, formatBytes } from '../lib/text'
import {
  PRIORITY_LABEL,
  TASK_STATUS_LABEL,
  type Attachment,
  type Priority,
  type Subtask,
  type Task,
  type TaskStatus,
} from '../lib/types'
import { useStore } from '../state/StoreContext'
import { useConfirm } from './confirm'
import { AutoTextarea, useDraft } from './fields'
import { ProjectOptions } from './forms'
import { CheckCircle, Dot, Percent, ProgressBar } from './ui'

/** Bočný panel s detailom úlohy (na telefóne cez celú obrazovku). */
export function TaskDrawer({ taskId, onClose }: { taskId: string | null; onClose: () => void }) {
  const { index, status } = useStore()
  const task = taskId ? index.taskById.get(taskId) : undefined
  const open = taskId !== null
  const panelRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    panelRef.current?.focus()
    const onKey = (e: KeyboardEvent) => {
      // Esc patrí najprv otvorenému potvrdzovaciemu oknu, až potom panelu.
      if (e.key === 'Escape' && !document.querySelector('dialog[open]')) onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = previous
      document.removeEventListener('keydown', onKey)
    }
  }, [open, onClose])

  // Úloha zmizla (zmazaná tu alebo na inom zariadení) – panel nemá čo zobraziť.
  useEffect(() => {
    if (open && !task && status === 'ready') onClose()
  }, [open, task, status, onClose])

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} aria-hidden />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label="Detail úlohy"
        tabIndex={-1}
        className="relative flex h-dvh w-full flex-col bg-bg shadow-2xl outline-none sm:max-w-[31rem] sm:border-l sm:border-line"
      >
        {task ? <TaskDetail key={task.id} task={task} onClose={onClose} /> : null}
      </div>
    </div>
  )
}

function TaskDetail({ task, onClose }: { task: Task; onClose: () => void }) {
  const { store, index } = useStore()
  const confirm = useConfirm()
  const project = index.projectById.get(task.project_id)
  const company = project ? index.companyById.get(project.company_id) : undefined
  const subtasks = index.subtasksByTask.get(task.id) ?? []
  const attachments = index.attachmentsByTask.get(task.id) ?? []
  const progress = index.taskProgress.get(task.id)!
  const done = task.status === 'done'

  const title = useDraft(task.title, (next) => {
    const trimmed = next.trim()
    if (trimmed) store.updateTask(task.id, { title: trimmed })
  })
  const notes = useDraft(task.notes, (next) => store.updateTask(task.id, { notes: next }))

  const remove = async () => {
    const ok = await confirm({
      title: 'Odstrániť úlohu?',
      message: `Úloha „${task.title}“ sa natrvalo zmaže spolu s podúlohami a prílohami.`,
      confirmLabel: 'Odstrániť',
      danger: true,
    })
    if (!ok) return
    store.deleteTask(task.id)
    onClose()
  }

  return (
    <>
      <header className="flex flex-none items-center gap-2 border-b border-line bg-surface px-3 py-2 pt-[calc(0.5rem+env(safe-area-inset-top))]">
        <button type="button" className="btn btn-ghost btn-icon" onClick={onClose} aria-label="Zavrieť detail">
          <X size={20} aria-hidden />
        </button>
        {project && (
          <Link
            to={`/projekty/${project.id}`}
            className="flex min-w-0 items-center gap-2 text-sm font-semibold text-muted hover:text-ink"
          >
            {company && <Dot color={company.color} />}
            <span className="truncate">
              {company ? `${company.name} · ` : ''}
              {project.name}
            </span>
          </Link>
        )}
        <button
          type="button"
          className="btn btn-ghost btn-icon ml-auto text-danger"
          onClick={remove}
          aria-label="Odstrániť úlohu"
        >
          <Trash2 size={18} aria-hidden />
        </button>
      </header>

      <div className="flex-1 space-y-6 overflow-y-auto px-4 py-5 pb-[calc(2rem+env(safe-area-inset-bottom))]">
        <div className="flex items-start gap-3">
          <div className="pt-1">
            <CheckCircle
              size="lg"
              checked={done}
              onToggle={() => store.toggleTaskDone(task.id)}
              label={done ? 'Označiť ako nedokončenú' : 'Označiť ako dokončenú'}
            />
          </div>
          <AutoTextarea
            {...title.bind}
            onChange={(e) => title.setDraft(e.target.value.replace(/\n/g, ' '))}
            onKeyDown={(e) => {
              if (e.key === 'Enter') e.currentTarget.blur()
            }}
            aria-label="Názov úlohy"
            maxLength={300}
            className={`w-full resize-none rounded-lg bg-transparent px-1 text-xl font-bold leading-snug outline-none focus:bg-surface ${
              done ? 'text-muted line-through' : ''
            }`}
          />
        </div>

        <div>
          <div className="mb-1.5 flex items-baseline justify-between text-sm">
            <span className="font-semibold">
              <Percent value={progress.percent} /> dokončené
            </span>
            <span className="text-muted">
              {progress.totalSubtasks > 0
                ? `hotové podúlohy: ${progress.doneSubtasks}/${progress.totalSubtasks}`
                : 'bez podúloh'}
            </span>
          </div>
          <ProgressBar percent={progress.percent} className="h-2" />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label" htmlFor="detail-status">
              Stav
            </label>
            <select
              id="detail-status"
              className="field"
              value={task.status}
              onChange={(e) => store.updateTask(task.id, { status: e.target.value as TaskStatus })}
            >
              {(Object.keys(TASK_STATUS_LABEL) as TaskStatus[]).map((s) => (
                <option key={s} value={s}>
                  {TASK_STATUS_LABEL[s]}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="detail-priority">
              Priorita
            </label>
            <select
              id="detail-priority"
              className="field"
              value={task.priority}
              onChange={(e) => store.updateTask(task.id, { priority: e.target.value as Priority })}
            >
              {(['high', 'medium', 'low'] as Priority[]).map((p) => (
                <option key={p} value={p}>
                  {PRIORITY_LABEL[p]}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="detail-due">
              Termín
            </label>
            <input
              id="detail-due"
              type="date"
              className="field"
              value={task.due_date ?? ''}
              onChange={(e) => store.updateTask(task.id, { due_date: e.target.value || null })}
            />
          </div>
          <div>
            <label className="label" htmlFor="detail-project">
              Projekt
            </label>
            <select
              id="detail-project"
              className="field"
              value={task.project_id}
              onChange={(e) => store.updateTask(task.id, { project_id: e.target.value })}
            >
              <ProjectOptions />
            </select>
          </div>
        </div>

        <section aria-labelledby="subtasks-title">
          <h3 id="subtasks-title" className="section-title mb-2">
            Podúlohy
          </h3>
          <div className="card overflow-hidden">
            {subtasks.length > 0 && (
              <ul className="divide-y divide-line">
                {subtasks.map((s) => (
                  <SubtaskRow key={s.id} subtask={s} />
                ))}
              </ul>
            )}
            <AddSubtask taskId={task.id} bordered={subtasks.length > 0} />
          </div>
        </section>

        <section aria-labelledby="notes-title">
          <h3 id="notes-title" className="section-title mb-2">
            Poznámky
          </h3>
          <AutoTextarea
            {...notes.bind}
            onChange={(e) => notes.setDraft(e.target.value)}
            aria-labelledby="notes-title"
            placeholder="Podrobnosti, kontakty, čo treba nezabudnúť…"
            className="field min-h-24 resize-none leading-relaxed"
          />
        </section>

        <AttachmentsSection taskId={task.id} attachments={attachments} />

        <p className="text-xs text-muted">
          Vytvorené {formatDateTime(task.created_at)}
          {task.completed_at ? ` · dokončené ${formatDateTime(task.completed_at)}` : ''}
        </p>
      </div>
    </>
  )
}

function SubtaskRow({ subtask }: { subtask: Subtask }) {
  const { store } = useStore()
  const title = useDraft(subtask.title, (next) => {
    const trimmed = next.trim()
    if (trimmed) store.renameSubtask(subtask.id, trimmed)
  })

  return (
    <li className="flex items-center gap-3 py-1 pl-3.5 pr-1">
      <CheckCircle
        size="sm"
        checked={subtask.is_done}
        onToggle={() => store.toggleSubtask(subtask.id)}
        label={`${subtask.is_done ? 'Zrušiť dokončenie' : 'Dokončiť'}: ${subtask.title}`}
      />
      <input
        {...title.bind}
        onChange={(e) => title.setDraft(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') e.currentTarget.blur()
        }}
        aria-label="Názov podúlohy"
        maxLength={300}
        className={`min-w-0 flex-1 rounded-md bg-transparent px-1 py-1.5 outline-none focus:bg-sunken ${
          subtask.is_done ? 'text-muted line-through' : ''
        }`}
      />
      <button
        type="button"
        className="btn btn-ghost btn-icon text-muted hover:text-danger"
        onClick={() => store.deleteSubtask(subtask.id)}
        aria-label={`Odstrániť podúlohu ${subtask.title}`}
      >
        <X size={16} aria-hidden />
      </button>
    </li>
  )
}

function AddSubtask({ taskId, bordered }: { taskId: string; bordered: boolean }) {
  const { store } = useStore()
  const [value, setValue] = useState('')

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const trimmed = value.trim()
    if (!trimmed) return
    store.addSubtask(taskId, trimmed)
    setValue('')
  }

  return (
    <form onSubmit={submit} className={`flex items-center gap-2 py-1 pl-3 pr-1 ${bordered ? 'border-t border-line' : ''}`}>
      <Plus size={18} className="flex-none text-muted" aria-hidden />
      <input
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder="Pridať podúlohu"
        aria-label="Nová podúloha"
        maxLength={300}
        enterKeyHint="done"
        className="min-w-0 flex-1 bg-transparent px-1 py-1.5 outline-none placeholder:text-muted"
      />
      <button type="submit" className="btn btn-ghost" disabled={!value.trim()}>
        Pridať
      </button>
    </form>
  )
}

function AttachmentsSection({ taskId, attachments }: { taskId: string; attachments: Attachment[] }) {
  const { store } = useStore()
  const confirm = useConfirm()
  const inputRef = useRef<HTMLInputElement>(null)
  const [uploading, setUploading] = useState(0)

  const upload = async (files: FileList | null) => {
    if (!files || files.length === 0) return
    const list = Array.from(files)
    setUploading((n) => n + list.length)
    for (const file of list) {
      await store.addAttachment(taskId, file)
      setUploading((n) => n - 1)
    }
    if (inputRef.current) inputRef.current.value = ''
  }

  const remove = async (attachment: Attachment) => {
    const ok = await confirm({
      title: 'Odstrániť prílohu?',
      message: `Súbor „${attachment.file_name}“ sa natrvalo zmaže.`,
      confirmLabel: 'Odstrániť',
      danger: true,
    })
    if (ok) store.deleteAttachment(attachment.id)
  }

  return (
    <section aria-labelledby="attachments-title">
      <h3 id="attachments-title" className="section-title mb-2">
        Prílohy
      </h3>
      {(attachments.length > 0 || uploading > 0) && (
        <ul className="card mb-2 divide-y divide-line overflow-hidden">
          {attachments.map((a) => (
            <li key={a.id} className="flex items-center gap-2 py-1 pl-3.5 pr-1">
              <FileText size={18} className="flex-none text-muted" aria-hidden />
              <button
                type="button"
                className="min-w-0 flex-1 py-1.5 text-left"
                onClick={() => void store.openAttachment(a)}
                title="Stiahnuť"
              >
                <span className="block truncate font-medium">{a.file_name}</span>
                <span className="block text-xs text-muted">{formatBytes(a.size_bytes)}</span>
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-icon text-muted"
                onClick={() => void store.openAttachment(a)}
                aria-label={`Stiahnuť ${a.file_name}`}
              >
                <Download size={16} aria-hidden />
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-icon text-muted hover:text-danger"
                onClick={() => void remove(a)}
                aria-label={`Odstrániť prílohu ${a.file_name}`}
              >
                <X size={16} aria-hidden />
              </button>
            </li>
          ))}
          {uploading > 0 && (
            <li className="flex items-center gap-2 px-3.5 py-2.5 text-sm text-muted">
              <LoaderCircle size={16} className="animate-spin" aria-hidden />
              Nahráva sa {countLabel(uploading, 'súbor', 'súbory', 'súborov')}…
            </li>
          )}
        </ul>
      )}
      <input
        ref={inputRef}
        type="file"
        multiple
        className="sr-only"
        tabIndex={-1}
        aria-hidden
        onChange={(e) => void upload(e.target.files)}
      />
      <button type="button" className="btn" onClick={() => inputRef.current?.click()}>
        <Paperclip size={16} aria-hidden />
        Pridať prílohu
      </button>
      <p className="mt-1.5 text-xs text-muted">Najviac {formatBytes(MAX_FILE_BYTES)} na súbor.</p>
    </section>
  )
}
