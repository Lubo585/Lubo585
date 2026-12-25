import { ChevronLeft, Pencil, Plus } from 'lucide-react'
import { useMemo, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { ProjectDialog } from '../components/forms'
import { TaskList } from '../components/TaskRow'
import { Dot, DueBadge, EmptyState, Percent, ProgressBar, ProjectStatusChip } from '../components/ui'
import { compareTasks } from '../lib/filters'
import { useStore } from '../state/StoreContext'

export function ProjectDetail() {
  const { id = '' } = useParams()
  const { store, index, today } = useStore()
  const navigate = useNavigate()
  const [editing, setEditing] = useState(false)
  const [title, setTitle] = useState('')

  const project = index.projectById.get(id)
  const tasks = index.tasksByProject.get(id)
  const { open, done } = useMemo(() => {
    const all = tasks ?? []
    return {
      open: all.filter((t) => t.status !== 'done').sort(compareTasks),
      done: all
        .filter((t) => t.status === 'done')
        .sort((a, b) => (b.completed_at ?? '').localeCompare(a.completed_at ?? '')),
    }
  }, [tasks])

  if (!project) {
    return (
      <EmptyState
        title="Projekt sa nenašiel"
        text="Možno bol medzičasom odstránený."
        action={
          <Link to="/projekty" className="btn btn-primary">
            Späť na projekty
          </Link>
        }
      />
    )
  }

  const company = index.companyById.get(project.company_id)
  const progress = index.projectProgress.get(project.id)!

  const addTask = (e: FormEvent) => {
    e.preventDefault()
    const trimmed = title.trim()
    if (!trimmed) return
    store.addTask({ project_id: project.id, title: trimmed })
    setTitle('')
  }

  return (
    <>
      <Link to="/projekty" className="mb-3 inline-flex items-center gap-1 text-sm font-semibold text-muted hover:text-ink">
        <ChevronLeft size={16} aria-hidden />
        Projekty
      </Link>

      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          {company && (
            <p className="mb-1 flex items-center gap-2 text-sm font-semibold text-muted">
              <Dot color={company.color} />
              {company.name}
            </p>
          )}
          <h1 className="text-2xl font-bold tracking-tight">{project.name}</h1>
          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1">
            <ProjectStatusChip status={project.status} />
            <DueBadge due={project.due_date} today={today} done={project.status === 'done'} />
          </div>
        </div>
        <button type="button" className="btn" onClick={() => setEditing(true)}>
          <Pencil size={16} aria-hidden />
          Upraviť
        </button>
      </div>

      {project.description && <p className="mb-5 max-w-2xl whitespace-pre-line text-muted">{project.description}</p>}

      <div className="card mb-7 p-4">
        <div className="flex items-baseline justify-between">
          <span className="text-3xl font-extrabold leading-none">
            <Percent value={progress.percent} />
          </span>
          <span className="text-sm text-muted tabular-nums">
            hotové úlohy: {progress.doneTasks}/{progress.totalTasks}
          </span>
        </div>
        <ProgressBar percent={progress.percent} className="mt-3 h-2" />
        <p className="mt-2 text-xs text-muted">Priemer percent dokončenia všetkých úloh projektu.</p>
      </div>

      <section aria-labelledby="project-tasks-title">
        <h2 id="project-tasks-title" className="section-title mb-2">
          Úlohy
        </h2>
        <form onSubmit={addTask} className="card mb-3 flex items-center gap-2 py-1 pl-3.5 pr-1">
          <Plus size={18} className="flex-none text-muted" aria-hidden />
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Pridať úlohu do projektu"
            aria-label="Nová úloha v projekte"
            maxLength={300}
            enterKeyHint="done"
            className="min-w-0 flex-1 bg-transparent px-1 py-2 outline-none placeholder:text-muted"
          />
          <button type="submit" className="btn btn-ghost" disabled={!title.trim()}>
            Pridať
          </button>
        </form>

        {open.length > 0 && <TaskList tasks={open} showProject={false} />}
        {open.length === 0 && done.length === 0 && (
          <p className="px-1 text-sm text-muted">Projekt zatiaľ nemá žiadne úlohy.</p>
        )}
        {open.length === 0 && done.length > 0 && (
          <p className="px-1 text-sm text-muted">Všetky úlohy projektu sú dokončené.</p>
        )}

        {done.length > 0 && (
          <details className="mt-5" open={open.length === 0}>
            <summary className="section-title mb-2 select-none">Dokončené · {done.length}</summary>
            <TaskList tasks={done} showProject={false} />
          </details>
        )}
      </section>

      {editing && (
        <ProjectDialog project={project} onClose={() => setEditing(false)} onDeleted={() => navigate('/projekty', { replace: true })} />
      )}
    </>
  )
}
