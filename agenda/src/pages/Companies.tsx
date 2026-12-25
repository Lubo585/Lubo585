import { Pencil, Plus } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { CompanyDialog } from '../components/forms'
import { Dot, EmptyState, PageHeader, Percent, ProgressBar } from '../components/ui'
import { averagePercent } from '../lib/derive'
import { countLabel, plural } from '../lib/text'
import type { Company } from '../lib/types'
import { useStore } from '../state/StoreContext'

export function Companies() {
  const { data, index, today } = useStore()
  const [dialog, setDialog] = useState<{ company?: Company } | null>(null)

  return (
    <>
      <PageHeader
        title="Firmy"
        subtitle={countLabel(data.companies.length, 'firma', 'firmy', 'firiem')}
        actions={
          <button type="button" className="btn btn-primary" onClick={() => setDialog({})}>
            <Plus size={18} aria-hidden />
            Nová firma
          </button>
        }
      />

      {data.companies.length === 0 ? (
        <EmptyState
          title="Zatiaľ nemáte žiadnu firmu"
          text="Firma je najvyššia úroveň – pod ňou sú projekty a v nich úlohy."
          action={
            <button type="button" className="btn btn-primary" onClick={() => setDialog({})}>
              Pridať firmu
            </button>
          }
        />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {data.companies.map((company) => {
            const projects = index.projectsByCompany.get(company.id) ?? []
            const tasks = projects.flatMap((p) => index.tasksByProject.get(p.id) ?? [])
            const open = tasks.filter((t) => t.status !== 'done').length
            const overdue = tasks.filter((t) => t.status !== 'done' && t.due_date !== null && t.due_date < today).length
            const percent = averagePercent(
              projects.filter((p) => p.status !== 'paused').map((p) => index.projectProgress.get(p.id)!.percent),
            )
            return (
              <article key={company.id} className="card flex flex-col p-4">
                <div className="flex items-start justify-between gap-2">
                  <h2 className="flex min-w-0 items-center gap-2.5 text-lg font-bold leading-snug">
                    <Dot color={company.color} className="size-3" />
                    <span className="truncate">{company.name}</span>
                  </h2>
                  <button
                    type="button"
                    className="btn btn-ghost btn-icon -mr-2 -mt-2 text-muted"
                    onClick={() => setDialog({ company })}
                    aria-label={`Upraviť firmu ${company.name}`}
                  >
                    <Pencil size={16} aria-hidden />
                  </button>
                </div>
                {company.note && <p className="mt-1 text-sm text-muted">{company.note}</p>}

                <div className="mt-4 flex items-baseline justify-between text-sm">
                  <span className="text-muted">
                    {countLabel(projects.length, 'projekt', 'projekty', 'projektov')} · {open}{' '}
                    {plural(open, 'otvorená úloha', 'otvorené úlohy', 'otvorených úloh')}
                    {overdue > 0 && <span className="font-semibold text-danger"> · {overdue} po termíne</span>}
                  </span>
                  <Percent value={percent} className="font-bold" />
                </div>
                <ProgressBar percent={percent} className="mt-1.5" />

                <div className="mt-4 flex gap-2">
                  <Link to={`/ulohy?firma=${company.id}`} className="btn flex-1">
                    Úlohy
                  </Link>
                  <Link to={`/projekty?firma=${company.id}`} className="btn flex-1">
                    Projekty
                  </Link>
                </div>
              </article>
            )
          })}
        </div>
      )}

      {dialog && <CompanyDialog company={dialog.company} onClose={() => setDialog(null)} />}
    </>
  )
}
