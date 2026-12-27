import { ChevronLeft, ChevronRight, Plus } from 'lucide-react'
import { useMemo, useState, type CSSProperties } from 'react'
import { useSearchParams } from 'react-router'
import { GoalCard, GoalDialog } from '../components/goals'
import { CountUp, ProgressRing, Reveal, useSmoothNavigate } from '../components/motion'
import { CheckCircle, Dot, EmptyState } from '../components/ui'
import { diffDays, formatDue } from '../lib/dates'
import { compareSteps, defaultGoalYear, GOAL_GRADIENT, quarterOf, yearElapsed } from '../lib/goals'
import { plural } from '../lib/text'
import type { Goal, GoalStep } from '../lib/types'
import { useStore } from '../state/StoreContext'

const QUARTER_MONTHS = ['január – marec', 'apríl – jún', 'júl – september', 'október – december']

function yearNote(year: number, today: string): string {
  const current = Number(today.slice(0, 4))
  if (year > current) {
    const days = diffDays(`${year}-01-01`, today)
    return `Rok ${year} sa začína o ${days} ${plural(days, 'deň', 'dni', 'dní')}.`
  }
  if (year < current) return `Rok ${year} je za vami.`
  const left = diffDays(`${year}-12-31`, today)
  return `Do konca roka ${plural(left, 'ostáva', 'ostávajú', 'ostáva')} ${left} ${plural(left, 'deň', 'dni', 'dní')}.`
}

export function Goals() {
  const { store, data, index, today } = useStore()
  const [params, setParams] = useSearchParams()
  const go = useSmoothNavigate()
  const [adding, setAdding] = useState(false)

  const fallbackYear = useMemo(() => defaultGoalYear(data.goals, today), [data.goals, today])
  const fromUrl = Number(params.get('rok'))
  const year = Number.isInteger(fromUrl) && fromUrl >= 2000 && fromUrl <= 2100 ? fromUrl : fallbackYear
  const setYear = (next: number) => setParams({ rok: String(next) }, { replace: true })

  const goals = useMemo(
    () =>
      data.goals
        .filter((g) => g.year === year)
        .sort((a, b) => a.position - b.position || a.created_at.localeCompare(b.created_at)),
    [data.goals, year],
  )

  const summary = useMemo(() => {
    let ratio = 0
    let doneSteps = 0
    let totalSteps = 0
    for (const g of goals) {
      const p = index.goalProgress.get(g.id)
      if (!p) continue
      ratio += p.ratio
      doneSteps += p.doneSteps
      totalSteps += p.totalSteps
    }
    return {
      percent: goals.length > 0 ? Math.round((ratio / goals.length) * 100) : 0,
      doneGoals: goals.filter((g) => g.status === 'done').length,
      doneSteps,
      totalSteps,
    }
  }, [goals, index])

  // Kroky s termínom v zobrazenom roku, rozdelené do štvrťrokov.
  const quarters = useMemo(() => {
    const goalIds = new Set(goals.map((g) => g.id))
    const buckets: { step: GoalStep; goal: Goal }[][] = [[], [], [], []]
    for (const step of data.goal_steps) {
      if (!goalIds.has(step.goal_id) || !step.due_date || Number(step.due_date.slice(0, 4)) !== year) continue
      buckets[quarterOf(step.due_date) - 1].push({ step, goal: index.goalById.get(step.goal_id)! })
    }
    for (const list of buckets) list.sort((a, b) => compareSteps(a.step, b.step))
    return buckets
  }, [data.goal_steps, goals, index, year])
  const hasTimeline = quarters.some((q) => q.length > 0)
  const elapsed = Math.round(yearElapsed(year, today) * 100)
  const currentQuarter = Number(today.slice(0, 4)) === year ? quarterOf(today) : null

  return (
    <>
      <div className="rise mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="section-title">Osobný plán</p>
          <div className="mt-1 flex items-center gap-1">
            <button type="button" className="btn btn-ghost btn-icon -ml-2" onClick={() => setYear(year - 1)} aria-label="Predchádzajúci rok">
              <ChevronLeft size={20} aria-hidden />
            </button>
            <h1 key={year} className="pop text-4xl font-extrabold tracking-tight tabular-nums lg:text-5xl">
              {year}
            </h1>
            <button type="button" className="btn btn-ghost btn-icon" onClick={() => setYear(year + 1)} aria-label="Nasledujúci rok">
              <ChevronRight size={20} aria-hidden />
            </button>
          </div>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => setAdding(true)}>
          <Plus size={18} aria-hidden />
          Nový cieľ
        </button>
      </div>

      {goals.length === 0 ? (
        <EmptyState
          title={`Na rok ${year} zatiaľ nemáte žiadny cieľ`}
          text="Pridajte si, čo chcete v tomto roku dosiahnuť. Ku každému cieľu si rozpíšete kroky a pridáte fotky, ktoré vám ho budú pripomínať."
          action={
            <div className="flex flex-wrap justify-center gap-2">
              <button type="button" className="btn btn-primary" onClick={() => setAdding(true)}>
                Pridať cieľ
              </button>
              {data.goals.length === 0 && (
                <button type="button" className="btn" onClick={() => void store.loadSampleData()}>
                  Načítať ukážkové dáta
                </button>
              )}
            </div>
          }
        />
      ) : (
        <>
          <section
            key={`summary-${year}`}
            className="rise card flex flex-wrap items-center gap-x-8 gap-y-5 p-5 lg:p-6"
            style={{ '--i': 1 } as CSSProperties}
            aria-label={`Súhrn roka ${year}`}
          >
            <ProgressRing percent={summary.percent} size={104} stroke={9} label={`Plán splnený na ${summary.percent} %`} className="text-accent">
              <span className="text-2xl font-extrabold text-ink">
                <CountUp value={summary.percent} />
                <span className="text-base">&nbsp;%</span>
              </span>
            </ProgressRing>
            <dl className="grid flex-1 grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-3">
              <div>
                <dt className="text-xs font-semibold text-muted">Ciele</dt>
                <dd className="text-2xl font-extrabold leading-tight">
                  <CountUp value={summary.doneGoals} />
                  <span className="text-muted">/{goals.length}</span>
                </dd>
                <dd className="text-xs text-muted">splnené</dd>
              </div>
              <div>
                <dt className="text-xs font-semibold text-muted">Kroky</dt>
                <dd className="text-2xl font-extrabold leading-tight">
                  <CountUp value={summary.doneSteps} />
                  <span className="text-muted">/{summary.totalSteps}</span>
                </dd>
                <dd className="text-xs text-muted">hotové</dd>
              </div>
              <div className="col-span-2 sm:col-span-1">
                <dt className="text-xs font-semibold text-muted">Uplynulo z roka</dt>
                <dd className="text-2xl font-extrabold leading-tight">
                  <CountUp value={elapsed} />
                  <span className="text-base">&nbsp;%</span>
                </dd>
                <dd className="text-xs text-muted">{yearNote(year, today)}</dd>
              </div>
            </dl>
          </section>

          <div key={`grid-${year}`} className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {goals.map((goal, i) => (
              <GoalCard key={goal.id} goal={goal} order={i + 2} />
            ))}
          </div>

          <section className="mt-10" aria-labelledby="timeline-title">
            <h2 id="timeline-title" className="section-title mb-3">
              Plán roka po štvrťrokoch
            </h2>
            {hasTimeline ? (
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
                {quarters.map((items, q) => (
                  <Reveal key={q} index={q}>
                    <div className={`card h-full p-4 ${currentQuarter === q + 1 ? 'border-accent/60' : ''}`}>
                      <div className="flex items-baseline justify-between gap-2">
                        <h3 className="font-bold">{q + 1}. štvrťrok</h3>
                        {currentQuarter === q + 1 && <span className="chip bg-accent-soft text-accent">teraz</span>}
                      </div>
                      <p className="text-xs text-muted">{QUARTER_MONTHS[q]}</p>
                      {items.length === 0 ? (
                        <p className="mt-4 text-sm text-muted">Bez naplánovaných krokov.</p>
                      ) : (
                        <ul className="mt-3 space-y-3">
                          {items.map(({ step, goal }) => {
                            const late = !step.is_done && step.due_date! < today
                            return (
                              <li key={step.id} className="flex items-start gap-3">
                                <span className="mt-0.5">
                                  <CheckCircle
                                    checked={step.is_done}
                                    onToggle={() => store.toggleGoalStep(step.id)}
                                    label={step.is_done ? `Označiť krok „${step.title}“ ako nehotový` : `Označiť krok „${step.title}“ ako hotový`}
                                    size="sm"
                                  />
                                </span>
                                <button type="button" className="min-w-0 flex-1 text-left" onClick={() => go(`/ciele/${goal.id}`)}>
                                  <span className={`block text-sm font-semibold leading-snug ${step.is_done ? 'text-muted line-through' : ''}`}>
                                    {step.title}
                                  </span>
                                  <span className="mt-0.5 flex items-center gap-1.5 text-xs text-muted">
                                    <Dot color={GOAL_GRADIENT[goal.category][0]} className="!size-2" />
                                    <span className="truncate">{goal.title}</span>
                                    <span className={`flex-none font-semibold ${late ? 'text-danger' : ''}`}>
                                      · {formatDue(step.due_date!, today)}
                                    </span>
                                  </span>
                                </button>
                              </li>
                            )
                          })}
                        </ul>
                      )}
                    </div>
                  </Reveal>
                ))}
              </div>
            ) : (
              <div className="card px-4 py-5 text-sm text-muted">
                Kroky zatiaľ nemajú termíny. Otvorte cieľ a pri krokoch doplňte dátum – zobrazia sa tu rozdelené do štvrťrokov.
              </div>
            )}
          </section>
        </>
      )}

      {adding && <GoalDialog defaultYear={year} onClose={() => setAdding(false)} onCreated={(goal) => go(`/ciele/${goal.id}`)} />}
    </>
  )
}
