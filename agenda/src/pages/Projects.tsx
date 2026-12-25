import { Plus } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { ProjectDialog } from '../components/forms'
import { Dot, DueBadge, EmptyState, PageHeader, Percent, ProgressBar, ProjectStatusChip } from '../components/ui'
import { countLabel } from '../lib/text'
import { PROJECT_STATUS_LABEL, type Project, type ProjectStatus } from '../lib/types'
import { useStore } from '../state/StoreContext'

function ProjectCard({ project }: { project: Project }) {
  const { index, today } = useStore()
  const progress = index.projectProgress.get(project.id)!
  const tasks = index.tasksByProject.get(project.id) ?? []
  const overdue = tasks.filter((t) => t.status !== 'done' && t.due_date !== null && t.due_date < today).length

  return (
    <Link to={`/projekty/${project.id}`} className="card block p-4 transition-colors hover:border-accent/50">
      <span className="flex items-start justify-between gap-3">
        <span className="font-bold leading-snug">{project.name}</span>
        <ProjectStatusChip status={project.status} />
      </span>
      {project.description && <span className="mt-1 block truncate text-sm text-muted">{project.description}</span>}
      <span className="mt-4 flex items-baseline justify-between text-sm">
        <span className="text-muted tabular-nums">
          hotové úlohy: {progress.doneTasks}/{progress.totalTasks}
        </span>
        <Percent value={progress.percent} className="font-bold" />
      </span>
      <ProgressBar percent={progress.percent} className="mt-1.5" />
      <span className="mt-3 flex min-h-5 flex-wrap items-center gap-x-3 gap-y-1">
        <DueBadge due={project.due_date} today={today} done={project.status === 'done'} />
        {overdue > 0 && (
          <span className="text-xs font-semibold text-danger">
            {countLabel(overdue, 'úloha', 'úlohy', 'úloh')} po termíne
          </span>
        )}
      </span>
    </Link>
  )
}

export function Projects() {
  const { data, index } = useStore()
  const [params, setParams] = useSearchParams()
  const [creating, setCreating] = useState(false)
  const companyId = params.get('firma') ?? ''
  const status = (params.get('stav') ?? '') as ProjectStatus | ''

  const setFilter = (key: 'firma' | 'stav', value: string) => {
    const next = new URLSearchParams(params)
    if (value) next.set(key, value)
    else next.delete(key)
    setParams(next, { replace: true })
  }

  const groups = useMemo(
    () =>
      data.companies
        .filter((c) => !companyId || c.id === companyId)
        .map((company) => ({
          company,
          projects: (index.projectsByCompany.get(company.id) ?? [])
            .filter((p) => !status || p.status === status)
            .sort((a, b) => a.name.localeCompare(b.name, 'sk')),
        }))
        .filter((g) => g.projects.length > 0),
    [data.companies, index, companyId, status],
  )

  const selectClass = (isActive: boolean) => `field ${isActive ? 'border-accent bg-accent-soft font-semibold text-accent' : ''}`

  return (
    <>
      <PageHeader
        title="Projekty"
        subtitle={countLabel(data.projects.length, 'projekt', 'projekty', 'projektov')}
        actions={
          <button type="button" className="btn btn-primary" onClick={() => setCreating(true)}>
            <Plus size={18} aria-hidden />
            Nový projekt
          </button>
        }
      />

      <div className="mb-5 grid grid-cols-2 gap-2 lg:max-w-md">
        <select
          aria-label="Filter podľa firmy"
          className={selectClass(companyId !== '')}
          value={companyId}
          onChange={(e) => setFilter('firma', e.target.value)}
        >
          <option value="">Všetky firmy</option>
          {data.companies.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <select
          aria-label="Filter podľa stavu"
          className={selectClass(status !== '')}
          value={status}
          onChange={(e) => setFilter('stav', e.target.value)}
        >
          <option value="">Všetky stavy</option>
          {(Object.keys(PROJECT_STATUS_LABEL) as ProjectStatus[]).map((s) => (
            <option key={s} value={s}>
              {PROJECT_STATUS_LABEL[s]}
            </option>
          ))}
        </select>
      </div>

      {groups.length === 0 ? (
        <EmptyState
          title={data.projects.length === 0 ? 'Zatiaľ nemáte žiadne projekty' : 'Filtrom nezodpovedá žiadny projekt'}
          text={data.projects.length === 0 ? 'Projekt združuje úlohy jednej firmy a ukazuje ich spoločné percento dokončenia.' : undefined}
          action={
            data.projects.length === 0 ? (
              <button type="button" className="btn btn-primary" onClick={() => setCreating(true)}>
                Pridať projekt
              </button>
            ) : undefined
          }
        />
      ) : (
        <div className="space-y-7">
          {groups.map(({ company, projects }) => (
            <section key={company.id} aria-label={company.name}>
              <h2 className="mb-2 flex items-center gap-2 font-bold">
                <Dot color={company.color} />
                {company.name}
              </h2>
              <div className="grid gap-3 sm:grid-cols-2">
                {projects.map((p) => (
                  <ProjectCard key={p.id} project={p} />
                ))}
              </div>
            </section>
          ))}
        </div>
      )}

      {creating && <ProjectDialog defaultCompanyId={companyId || undefined} onClose={() => setCreating(false)} />}
    </>
  )
}
