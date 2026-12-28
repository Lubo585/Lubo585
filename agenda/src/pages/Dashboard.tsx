import { ArrowRight, Gem, HeartHandshake, Landmark, Skull, type LucideIcon } from 'lucide-react'
import { useMemo, useState, type CSSProperties } from 'react'
import { Link } from 'react-router'
import { GoalCard } from '../components/goals'
import { TaskList } from '../components/TaskRow'
import { Dot, DueBadge, EmptyState, Percent, ProgressBar } from '../components/ui'
import { addDays, formatDue, formatLongDate } from '../lib/dates'
import { averagePercent } from '../lib/derive'
import { compareTasks } from '../lib/filters'
import { sumAssets } from '../lib/assets'
import { debtSummary } from '../lib/debts'
import { defaultGoalYear, greeting } from '../lib/goals'
import { loanSummary } from '../lib/loans'
import { formatMoneyWhole } from '../lib/money'
import { plural } from '../lib/text'
import { useProfile } from '../state/profile'
import { useStore } from '../state/StoreContext'
import { useUi } from '../state/ui'

/** Osobné privítanie: pozdrav podľa hodiny, dátum a krátke zhrnutie dňa. */
function Welcome({ summary }: { summary?: string }) {
  const { today } = useStore()
  const { name } = useProfile()
  const [hour] = useState(() => new Date().getHours())
  return (
    <div className="rise mb-6">
      <p className="text-sm font-semibold text-muted">{formatLongDate(today)}</p>
      <h1 className="mt-0.5 text-balance text-3xl font-extrabold tracking-tight lg:text-4xl">
        {greeting(hour)}
        {name && `, ${name}`}
      </h1>
      {summary && <p className="mt-1.5 text-muted">{summary}</p>}
      {!name && (
        <p className="mt-1.5 text-sm text-muted">
          <Link to="/nastavenia" className="font-semibold text-accent">
            Nastavte si oslovenie
          </Link>
          , aby vás aplikácia zdravila menom.
        </p>
      )}
    </div>
  )
}

/** Vodorovný pás s cieľmi najbližšieho roka – to, k čomu denné úlohy smerujú. */
function GoalsStrip() {
  const { data, today } = useStore()
  const year = useMemo(() => defaultGoalYear(data.goals, today), [data.goals, today])
  const goals = useMemo(
    () =>
      data.goals
        .filter((g) => g.year === year)
        .sort((a, b) => a.position - b.position || a.created_at.localeCompare(b.created_at)),
    [data.goals, year],
  )

  return (
    <section className="rise mb-8" style={{ '--i': 1 } as CSSProperties} aria-labelledby="goals-strip-title">
      <div className="mb-2 flex items-baseline justify-between gap-3">
        <h2 id="goals-strip-title" className="section-title">
          Moje ciele {year}
        </h2>
        <Link to="/ciele" className="flex items-center gap-1 text-xs font-semibold text-accent">
          Plán roka
          <ArrowRight size={13} aria-hidden />
        </Link>
      </div>
      {goals.length > 0 ? (
        <div className="strip -mx-4 flex gap-3 overflow-x-auto px-4 pb-2 pt-1 lg:mx-0 lg:grid lg:grid-cols-3 lg:overflow-visible lg:px-0">
          {goals.map((goal, i) => (
            <GoalCard key={goal.id} goal={goal} order={i + 2} className="w-[78%] flex-none snap-center sm:w-72 lg:w-auto" />
          ))}
        </div>
      ) : (
        <Link to="/ciele" className="card block px-4 py-5 text-sm text-muted transition-colors hover:border-accent/50">
          Zatiaľ nemáte žiadny cieľ na rok {year}.{' '}
          <span className="font-semibold text-accent">Pridať prvý cieľ</span>
        </Link>
      )}
    </section>
  )
}

function PersonalTile({ to, icon: Icon, tint, label, value, hint, order }: {
  to: string
  icon: LucideIcon
  tint: string
  label: string
  value: string
  hint: string
  order: number
}) {
  return (
    <Link to={to} className="card pressable rise block px-4 py-3.5" style={{ '--i': order } as CSSProperties}>
      <span className="flex items-center gap-2 text-xs font-semibold text-muted">
        <span className="flex size-6 items-center justify-center rounded-md text-white" style={{ background: tint }}>
          <Icon size={14} aria-hidden />
        </span>
        {label}
      </span>
      <span className="mt-2 block truncate text-2xl font-extrabold leading-none tabular-nums">{value}</span>
      <span className="mt-1.5 block truncate text-xs text-muted">{hint}</span>
    </Link>
  )
}

/** Osobné sekcie na jeden pohľad: komu poďakovať, kto dlhuje a koľko ešte splácam. */
function PersonalTiles() {
  const { data, today } = useStore()
  const numbers = useMemo(() => {
    const waiting = data.thanks.filter((t) => t.sent_on === null).length
    const open = data.debts.filter((d) => d.paid_on === null)
    const owed = open.reduce((sum, d) => sum + debtSummary(d, data.debt_costs.filter((c) => c.debt_id === d.id), today).total, 0)
    const mine = data.loans.filter((l) => l.direction === 'owe')
    const mineIds = new Set(mine.map((l) => l.id))
    const schedule = loanSummary(data.loan_payments.filter((p) => mineIds.has(p.loan_id)), today)
    // Úvery bez kalendára (kontokorent, jednorazový doplatok) sa počítajú celou výškou.
    const scheduled = new Set(data.loan_payments.map((p) => p.loan_id))
    const unscheduled = mine.filter((l) => !scheduled.has(l.id)).reduce((sum, l) => sum + l.principal, 0)
    const assets = sumAssets(data.assets)
    return { waiting, debtors: open.length, owed, remaining: schedule.remaining + unscheduled, next: schedule.next, assets }
  }, [data.thanks, data.debts, data.debt_costs, data.loans, data.loan_payments, data.assets, today])

  return (
    <div className="mb-7 grid grid-cols-2 gap-3 lg:grid-cols-4">
      <PersonalTile
        to="/banditi"
        icon={Skull}
        tint="linear-gradient(145deg, #48484a, #0b0b0c)"
        label="Banditi"
        value={formatMoneyWhole(numbers.owed)}
        hint={`${numbers.debtors} ${plural(numbers.debtors, 'dlžník', 'dlžníci', 'dlžníkov')} vrátane úrokov`}
        order={2}
      />
      <PersonalTile
        to="/uvery"
        icon={Landmark}
        tint="linear-gradient(145deg, #3478f6, #1b2a6b)"
        label="Úvery"
        value={formatMoneyWhole(numbers.remaining)}
        hint={numbers.next ? `najbližšia splátka ${formatDue(numbers.next.due_date, today).toLowerCase()}` : 'žiadna splátka'}
        order={3}
      />
      <PersonalTile
        to="/majetok"
        icon={Gem}
        tint="linear-gradient(145deg, #c79a3a, #7a5412)"
        label="Majetok"
        value={formatMoneyWhole(numbers.assets.total)}
        hint={`${numbers.assets.count} ${plural(numbers.assets.count, 'položka', 'položky', 'položiek')}`}
        order={4}
      />
      <PersonalTile
        to="/podakovanie"
        icon={HeartHandshake}
        tint="linear-gradient(145deg, #ff8a5c, #d6336c)"
        label="Poďakovanie"
        value={String(numbers.waiting)}
        hint={`${plural(numbers.waiting, 'človek čaká', 'ľudia čakajú', 'ľudí čaká')} na poďakovanie`}
        order={5}
      />
    </div>
  )
}

function StatTile({ label, value, hint, to, tone = 'default' }: {
  label: string
  value: number
  hint: string
  to: string
  tone?: 'default' | 'danger' | 'warn'
}) {
  const color = value === 0 ? 'text-ink' : tone === 'danger' ? 'text-danger' : tone === 'warn' ? 'text-warn' : 'text-ink'
  return (
    <Link to={to} className="card block px-4 py-3.5 transition-colors hover:border-accent/50">
      <span className="block text-xs font-semibold text-muted">{label}</span>
      <span className={`mt-1 block text-3xl font-extrabold leading-none tabular-nums ${color}`}>{value}</span>
      <span className="mt-1.5 block text-xs text-muted">{hint}</span>
    </Link>
  )
}

export function Dashboard() {
  const { store, data, index, today } = useStore()
  const { newTask } = useUi()

  const stats = useMemo(() => {
    const open = data.tasks.filter((t) => t.status !== 'done')
    const weekEnd = addDays(today, 7)
    const overdue = open.filter((t) => t.due_date !== null && t.due_date < today)
    const dueToday = open.filter((t) => t.due_date === today)
    const upcoming = open.filter((t) => t.due_date !== null && t.due_date > today && t.due_date <= weekEnd)
    return {
      open,
      overdue,
      dueToday,
      upcoming: upcoming.sort(compareTasks),
      attention: [...overdue, ...dueToday].sort(compareTasks),
    }
  }, [data.tasks, today])

  const activeProjects = useMemo(
    () =>
      data.projects
        .filter((p) => p.status === 'active')
        .sort((a, b) => (a.due_date ?? '9999').localeCompare(b.due_date ?? '9999')),
    [data.projects],
  )

  if (data.companies.length === 0) {
    return (
      <>
        <Welcome />
        <GoalsStrip />
        <PersonalTiles />
        <EmptyState
          title="Zatiaľ tu nemáte žiadne úlohy"
          text="Začnite firmou, pridajte k nej projekt a potom úlohy. Ak si chcete aplikáciu najprv len vyskúšať, načítajte si ukážkové dáta."
          action={
            <div className="flex flex-wrap justify-center gap-2">
              <Link to="/firmy" className="btn btn-primary">
                Pridať firmu
              </Link>
              <button type="button" className="btn" onClick={() => void store.loadSampleData()}>
                Načítať ukážkové dáta
              </button>
            </div>
          }
        />
      </>
    )
  }

  const { overdue, dueToday, upcoming, attention, open } = stats
  const parts: string[] = []
  if (overdue.length > 0) parts.push(`${overdue.length} ${plural(overdue.length, 'úlohu', 'úlohy', 'úloh')} po termíne`)
  if (dueToday.length > 0) parts.push(`${dueToday.length} ${plural(dueToday.length, 'úlohu', 'úlohy', 'úloh')} na dnes`)
  const summary = parts.length > 0 ? `Máte ${parts.join(' a ')}.` : 'Na dnes nemáte žiadny termín a nič nie je po termíne.'

  return (
    <>
      <Welcome summary={summary} />
      <GoalsStrip />
      <PersonalTiles />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile label="Po termíne" value={overdue.length} hint="treba riešiť hneď" to="/ulohy?termin=overdue" tone="danger" />
        <StatTile label="Dnes" value={dueToday.length} hint="s dnešným termínom" to="/ulohy?termin=today" tone="warn" />
        <StatTile
          label="Najbližších 7 dní"
          value={dueToday.length + upcoming.length}
          hint="vrátane dneška"
          to="/ulohy?termin=week"
        />
        <StatTile label="Otvorené úlohy" value={open.length} hint="vo všetkých projektoch" to="/ulohy" />
      </div>

      <div className="mt-7 grid gap-7 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <div className="space-y-7">
          <section aria-labelledby="attention-title">
            <h2 id="attention-title" className="section-title mb-2">
              Vyžaduje pozornosť
            </h2>
            {attention.length > 0 ? (
              <TaskList tasks={attention} />
            ) : (
              <div className="card px-4 py-5 text-sm text-muted">Žiadna úloha nie je po termíne ani na dnes.</div>
            )}
          </section>

          <section aria-labelledby="upcoming-title">
            <h2 id="upcoming-title" className="section-title mb-2">
              Najbližšie termíny
            </h2>
            {upcoming.length > 0 ? (
              <TaskList tasks={upcoming} />
            ) : (
              <div className="card px-4 py-5 text-sm text-muted">
                V nasledujúcich 7 dňoch nemáte žiadny termín.{' '}
                <button type="button" className="font-semibold text-accent" onClick={() => newTask()}>
                  Pridať úlohu
                </button>
              </div>
            )}
          </section>
        </div>

        <div className="space-y-7">
          <section aria-labelledby="projects-title">
            <div className="mb-2 flex items-baseline justify-between">
              <h2 id="projects-title" className="section-title">
                Aktívne projekty
              </h2>
              <Link to="/projekty" className="text-xs font-semibold text-accent">
                Všetky projekty
              </Link>
            </div>
            {activeProjects.length > 0 ? (
              <ul className="card divide-y divide-line overflow-hidden">
                {activeProjects.map((project) => {
                  const progress = index.projectProgress.get(project.id)!
                  const company = index.companyById.get(project.company_id)
                  return (
                    <li key={project.id}>
                      <Link to={`/projekty/${project.id}`} className="block px-4 py-3 transition-colors hover:bg-sunken/60">
                        <span className="flex items-baseline justify-between gap-3">
                          <span className="flex min-w-0 items-center gap-2 font-semibold">
                            {company && <Dot color={company.color} />}
                            <span className="truncate">{project.name}</span>
                          </span>
                          <Percent value={progress.percent} className="text-sm font-bold" />
                        </span>
                        <ProgressBar percent={progress.percent} className="mt-2" />
                        <span className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
                          <span className="tabular-nums">
                            hotové úlohy: {progress.doneTasks}/{progress.totalTasks}
                          </span>
                          <DueBadge due={project.due_date} today={today} />
                        </span>
                      </Link>
                    </li>
                  )
                })}
              </ul>
            ) : (
              <div className="card px-4 py-5 text-sm text-muted">Nemáte žiadny aktívny projekt.</div>
            )}
          </section>

          <section aria-labelledby="companies-title">
            <h2 id="companies-title" className="section-title mb-2">
              Firmy
            </h2>
            <ul className="card divide-y divide-line overflow-hidden">
              {data.companies.map((company) => {
                const projects = index.projectsByCompany.get(company.id) ?? []
                const tasks = projects.flatMap((p) => index.tasksByProject.get(p.id) ?? [])
                const openCount = tasks.filter((t) => t.status !== 'done').length
                const overdueCount = tasks.filter(
                  (t) => t.status !== 'done' && t.due_date !== null && t.due_date < today,
                ).length
                const percent = averagePercent(
                  projects.filter((p) => p.status !== 'paused').map((p) => index.projectProgress.get(p.id)!.percent),
                )
                return (
                  <li key={company.id}>
                    <Link
                      to={`/ulohy?firma=${company.id}`}
                      className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-sunken/60"
                    >
                      <Dot color={company.color} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-semibold">{company.name}</span>
                        <span className="block text-xs text-muted">
                          {openCount} {plural(openCount, 'otvorená úloha', 'otvorené úlohy', 'otvorených úloh')}
                          {overdueCount > 0 && <span className="font-semibold text-danger"> · {overdueCount} po termíne</span>}
                        </span>
                      </span>
                      <Percent value={percent} className="text-sm font-bold text-muted" />
                    </Link>
                  </li>
                )
              })}
            </ul>
          </section>
        </div>
      </div>
    </>
  )
}
