import { Check } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import {
  COMPANY_COLORS,
  PRIORITY_LABEL,
  PROJECT_STATUS_LABEL,
  type Company,
  type Priority,
  type Project,
  type ProjectStatus,
} from '../lib/types'
import { useStore } from '../state/StoreContext'
import { useToast } from '../state/toast'
import { useUi } from '../state/ui'
import { useConfirm } from './confirm'
import { Dialog } from './Dialog'

/** Zoznam projektov zoskupený podľa firiem – pre výberové polia. */
export function ProjectOptions() {
  const { data, index } = useStore()
  return (
    <>
      {data.companies.map((company) => {
        const projects = index.projectsByCompany.get(company.id) ?? []
        if (projects.length === 0) return null
        return (
          <optgroup key={company.id} label={company.name}>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </optgroup>
        )
      })}
    </>
  )
}

// --- firma -----------------------------------------------------------------

export function CompanyDialog({ company, onClose }: { company?: Company; onClose: () => void }) {
  const { store, index } = useStore()
  const confirm = useConfirm()
  const [name, setName] = useState(company?.name ?? '')
  const [color, setColor] = useState(company?.color ?? COMPANY_COLORS[0])
  const [note, setNote] = useState(company?.note ?? '')

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const trimmed = name.trim()
    if (!trimmed) return
    if (company) store.updateCompany(company.id, { name: trimmed, color, note: note.trim() })
    else store.addCompany({ name: trimmed, color, note: note.trim() })
    onClose()
  }

  const remove = async () => {
    if (!company) return
    const projects = index.projectsByCompany.get(company.id)?.length ?? 0
    const ok = await confirm({
      title: 'Odstrániť firmu?',
      message:
        projects > 0
          ? `Spolu s firmou „${company.name}“ sa natrvalo zmažú aj všetky jej projekty, úlohy a prílohy.`
          : `Firma „${company.name}“ sa natrvalo zmaže.`,
      confirmLabel: 'Odstrániť',
      danger: true,
    })
    if (!ok) return
    store.deleteCompany(company.id)
    onClose()
  }

  return (
    <Dialog
      open
      onClose={onClose}
      title={company ? 'Upraviť firmu' : 'Nová firma'}
      footer={
        <>
          {company && (
            <button type="button" className="btn btn-ghost text-danger" onClick={remove}>
              Odstrániť
            </button>
          )}
          <button type="button" className="btn ml-auto" onClick={onClose}>
            Zrušiť
          </button>
          <button type="submit" form="company-form" className="btn btn-primary" disabled={!name.trim()}>
            Uložiť
          </button>
        </>
      }
    >
      <form id="company-form" onSubmit={submit} className="space-y-4">
        <div>
          <label className="label" htmlFor="company-name">
            Názov
          </label>
          <input
            id="company-name"
            className="field"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={200}
            autoFocus
            required
          />
        </div>
        <div>
          <span className="label">Farba</span>
          <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Farba firmy">
            {COMPANY_COLORS.map((c) => (
              <button
                key={c}
                type="button"
                role="radio"
                aria-checked={color === c}
                aria-label={`Farba ${c}`}
                onClick={() => setColor(c)}
                className="flex size-9 items-center justify-center rounded-full text-white"
                style={{ background: c }}
              >
                {color === c && <Check size={16} strokeWidth={3} aria-hidden />}
              </button>
            ))}
          </div>
        </div>
        <div>
          <label className="label" htmlFor="company-note">
            Poznámka
          </label>
          <textarea
            id="company-note"
            className="field"
            rows={3}
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </div>
      </form>
    </Dialog>
  )
}

// --- projekt ---------------------------------------------------------------

export function ProjectDialog({
  project,
  defaultCompanyId,
  onClose,
  onDeleted,
}: {
  project?: Project
  defaultCompanyId?: string
  onClose: () => void
  onDeleted?: () => void
}) {
  const { store, data, index } = useStore()
  const confirm = useConfirm()
  const [name, setName] = useState(project?.name ?? '')
  const [companyId, setCompanyId] = useState(project?.company_id ?? defaultCompanyId ?? data.companies[0]?.id ?? '')
  const [status, setStatus] = useState<ProjectStatus>(project?.status ?? 'active')
  const [dueDate, setDueDate] = useState(project?.due_date ?? '')
  const [description, setDescription] = useState(project?.description ?? '')

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const trimmed = name.trim()
    if (!trimmed || !companyId) return
    const values = {
      name: trimmed,
      company_id: companyId,
      status,
      due_date: dueDate || null,
      description: description.trim(),
    }
    if (project) store.updateProject(project.id, values)
    else store.addProject(values)
    onClose()
  }

  const remove = async () => {
    if (!project) return
    const tasks = index.tasksByProject.get(project.id)?.length ?? 0
    const ok = await confirm({
      title: 'Odstrániť projekt?',
      message:
        tasks > 0
          ? `Spolu s projektom „${project.name}“ sa natrvalo zmažú aj jeho úlohy, podúlohy a prílohy.`
          : `Projekt „${project.name}“ sa natrvalo zmaže.`,
      confirmLabel: 'Odstrániť',
      danger: true,
    })
    if (!ok) return
    store.deleteProject(project.id)
    onClose()
    onDeleted?.()
  }

  if (data.companies.length === 0) {
    return (
      <Dialog open onClose={onClose} title="Nový projekt">
        <p className="text-sm text-muted">Projekt patrí vždy k firme. Najprv si preto vytvorte aspoň jednu firmu.</p>
        <Link to="/firmy" className="btn btn-primary mt-4" onClick={onClose}>
          Prejsť na firmy
        </Link>
      </Dialog>
    )
  }

  return (
    <Dialog
      open
      onClose={onClose}
      title={project ? 'Upraviť projekt' : 'Nový projekt'}
      footer={
        <>
          {project && (
            <button type="button" className="btn btn-ghost text-danger" onClick={remove}>
              Odstrániť
            </button>
          )}
          <button type="button" className="btn ml-auto" onClick={onClose}>
            Zrušiť
          </button>
          <button type="submit" form="project-form" className="btn btn-primary" disabled={!name.trim()}>
            Uložiť
          </button>
        </>
      }
    >
      <form id="project-form" onSubmit={submit} className="space-y-4">
        <div>
          <label className="label" htmlFor="project-name">
            Názov
          </label>
          <input
            id="project-name"
            className="field"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={200}
            autoFocus
            required
          />
        </div>
        <div>
          <label className="label" htmlFor="project-company">
            Firma
          </label>
          <select id="project-company" className="field" value={companyId} onChange={(e) => setCompanyId(e.target.value)}>
            {data.companies.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label" htmlFor="project-status">
              Stav
            </label>
            <select
              id="project-status"
              className="field"
              value={status}
              onChange={(e) => setStatus(e.target.value as ProjectStatus)}
            >
              {(Object.keys(PROJECT_STATUS_LABEL) as ProjectStatus[]).map((s) => (
                <option key={s} value={s}>
                  {PROJECT_STATUS_LABEL[s]}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="project-due">
              Termín
            </label>
            <input
              id="project-due"
              type="date"
              className="field"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
            />
          </div>
        </div>
        <div>
          <label className="label" htmlFor="project-description">
            Popis
          </label>
          <textarea
            id="project-description"
            className="field"
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>
      </form>
    </Dialog>
  )
}

// --- nová úloha ------------------------------------------------------------

export function NewTaskDialog({ defaultProjectId, onClose }: { defaultProjectId?: string; onClose: () => void }) {
  const { store, data } = useStore()
  const { openTask } = useUi()
  const toast = useToast()
  const [title, setTitle] = useState('')
  const [projectId, setProjectId] = useState(defaultProjectId ?? data.projects.find((p) => p.status === 'active')?.id ?? data.projects[0]?.id ?? '')
  const [dueDate, setDueDate] = useState('')
  const [priority, setPriority] = useState<Priority>('medium')

  if (data.projects.length === 0) {
    return (
      <Dialog open onClose={onClose} title="Nová úloha">
        <p className="text-sm text-muted">
          Úloha patrí vždy do projektu a projekt k firme. Najprv si preto vytvorte firmu a v nej projekt.
        </p>
        <Link to={data.companies.length === 0 ? '/firmy' : '/projekty'} className="btn btn-primary mt-4" onClick={onClose}>
          {data.companies.length === 0 ? 'Prejsť na firmy' : 'Prejsť na projekty'}
        </Link>
      </Dialog>
    )
  }

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const trimmed = title.trim()
    if (!trimmed || !projectId) return
    const task = store.addTask({ project_id: projectId, title: trimmed, due_date: dueDate || null, priority })
    toast('Úloha bola pridaná.')
    onClose()
    // Detail sa otvorí hneď, aby sa dali doplniť podúlohy, poznámky a prílohy.
    openTask(task.id)
  }

  return (
    <Dialog
      open
      onClose={onClose}
      title="Nová úloha"
      footer={
        <>
          <button type="button" className="btn ml-auto" onClick={onClose}>
            Zrušiť
          </button>
          <button type="submit" form="task-form" className="btn btn-primary" disabled={!title.trim()}>
            Pridať úlohu
          </button>
        </>
      }
    >
      <form id="task-form" onSubmit={submit} className="space-y-4">
        <div>
          <label className="label" htmlFor="task-title">
            Čo treba urobiť
          </label>
          <input
            id="task-title"
            className="field"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={300}
            autoFocus
            required
          />
        </div>
        <div>
          <label className="label" htmlFor="task-project">
            Projekt
          </label>
          <select id="task-project" className="field" value={projectId} onChange={(e) => setProjectId(e.target.value)}>
            <ProjectOptions />
          </select>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label" htmlFor="task-due">
              Termín
            </label>
            <input id="task-due" type="date" className="field" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
          </div>
          <div>
            <label className="label" htmlFor="task-priority">
              Priorita
            </label>
            <select
              id="task-priority"
              className="field"
              value={priority}
              onChange={(e) => setPriority(e.target.value as Priority)}
            >
              {(['high', 'medium', 'low'] as Priority[]).map((p) => (
                <option key={p} value={p}>
                  {PRIORITY_LABEL[p]}
                </option>
              ))}
            </select>
          </div>
        </div>
      </form>
    </Dialog>
  )
}
