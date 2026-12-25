import { useMemo } from 'react'
import { useSearchParams } from 'react-router'
import { TaskList } from '../components/TaskRow'
import { EmptyState, PageHeader } from '../components/ui'
import {
  activeFilterCount,
  DEFAULT_FILTERS,
  filterTasks,
  filtersFromParams,
  filtersToParams,
  groupTasks,
  type DueFilter,
  type PriorityFilter,
  type StatusFilter,
  type TaskFilters,
} from '../lib/filters'
import { countLabel } from '../lib/text'
import { useStore } from '../state/StoreContext'
import { useUi } from '../state/ui'

const STATUS_OPTIONS: [StatusFilter, string][] = [
  ['open', 'Otvorené'],
  ['all', 'Všetky stavy'],
  ['todo', 'Nezačaté'],
  ['in_progress', 'Rozpracované'],
  ['done', 'Dokončené'],
]

const DUE_OPTIONS: [DueFilter, string][] = [
  ['all', 'Všetky termíny'],
  ['overdue', 'Po termíne'],
  ['today', 'Dnes'],
  ['week', 'Najbližších 7 dní'],
  ['month', 'Do konca mesiaca'],
  ['none', 'Bez termínu'],
]

const PRIORITY_OPTIONS: [PriorityFilter, string][] = [
  ['all', 'Všetky priority'],
  ['high', 'Vysoká priorita'],
  ['medium', 'Stredná priorita'],
  ['low', 'Nízka priorita'],
]

export function Tasks() {
  const { data, index, today } = useStore()
  const { newTask } = useUi()
  const [params, setParams] = useSearchParams()
  const filters = useMemo(() => filtersFromParams(params), [params])

  const update = (patch: Partial<TaskFilters>) => {
    setParams(filtersToParams({ ...filters, ...patch }, params), { replace: true })
  }

  const matching = useMemo(() => filterTasks(data.tasks, index, filters, today), [data.tasks, index, filters, today])
  const groups = useMemo(() => groupTasks(matching, today), [matching, today])

  // Hľadanie rešpektuje filter stavu; ak ním niečo zapadne, ponúkneme rozšírenie na všetky stavy.
  const hiddenByStatus = useMemo(() => {
    if (!filters.query.trim() || filters.status === 'all') return 0
    return filterTasks(data.tasks, index, { ...filters, status: 'all' }, today).length - matching.length
  }, [data.tasks, index, filters, today, matching.length])

  const active = activeFilterCount(filters)
  const selectClass = (isActive: boolean) => `field ${isActive ? 'border-accent bg-accent-soft font-semibold text-accent' : ''}`

  return (
    <>
      <PageHeader title="Úlohy" subtitle={countLabel(matching.length, 'úloha', 'úlohy', 'úloh')} />

      <div className="mb-5 grid grid-cols-2 gap-2 lg:grid-cols-4">
        <select
          aria-label="Filter podľa firmy"
          className={selectClass(filters.companyId !== '')}
          value={filters.companyId}
          onChange={(e) => update({ companyId: e.target.value })}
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
          className={selectClass(filters.status !== DEFAULT_FILTERS.status)}
          value={filters.status}
          onChange={(e) => update({ status: e.target.value as StatusFilter })}
        >
          {STATUS_OPTIONS.map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
        <select
          aria-label="Filter podľa termínu"
          className={selectClass(filters.due !== DEFAULT_FILTERS.due)}
          value={filters.due}
          onChange={(e) => update({ due: e.target.value as DueFilter })}
        >
          {DUE_OPTIONS.map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
        <select
          aria-label="Filter podľa priority"
          className={selectClass(filters.priority !== DEFAULT_FILTERS.priority)}
          value={filters.priority}
          onChange={(e) => update({ priority: e.target.value as PriorityFilter })}
        >
          {PRIORITY_OPTIONS.map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </div>

      {active > 0 && (
        <p className="-mt-2 mb-4 text-sm text-muted">
          {filters.query.trim() && <>Výsledky pre „{filters.query.trim()}“. </>}
          <button type="button" className="font-semibold text-accent" onClick={() => update(DEFAULT_FILTERS)}>
            Zrušiť filtre
          </button>
        </p>
      )}

      {groups.length === 0 ? (
        <EmptyState
          title={data.tasks.length === 0 ? 'Zatiaľ nemáte žiadne úlohy' : 'Filtrom nezodpovedá žiadna úloha'}
          text={
            data.tasks.length === 0
              ? 'Pridajte prvú úlohu a rozdeľte ju na podúlohy – percento dokončenia sa bude počítať samo.'
              : 'Skúste zmeniť alebo zrušiť filtre.'
          }
          action={
            data.tasks.length === 0 ? (
              <button type="button" className="btn btn-primary" onClick={() => newTask()}>
                Pridať úlohu
              </button>
            ) : undefined
          }
        />
      ) : (
        <div className="space-y-6">
          {groups.map((group) => (
            <section key={group.key} aria-label={group.label}>
              <h2 className={`section-title mb-2 ${group.key === 'overdue' ? 'text-danger' : ''}`}>
                {group.label} <span className="font-semibold tabular-nums opacity-70">· {group.tasks.length}</span>
              </h2>
              <TaskList tasks={group.tasks} />
            </section>
          ))}
        </div>
      )}

      {hiddenByStatus > 0 && (
        <p className="mt-5 text-center text-sm text-muted">
          Hľadaniu zodpovedá aj {countLabel(hiddenByStatus, 'úloha', 'úlohy', 'úloh')} v inom stave.{' '}
          <button type="button" className="font-semibold text-accent" onClick={() => update({ status: 'all' })}>
            Zobraziť všetky
          </button>
        </p>
      )}
    </>
  )
}
