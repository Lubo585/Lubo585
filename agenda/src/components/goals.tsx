import {
  Briefcase,
  CalendarDays,
  CarFront,
  HeartPulse,
  House,
  PiggyBank,
  Plane,
  Sparkles,
  Trophy,
  Users,
  type LucideIcon,
} from 'lucide-react'
import { useEffect, useState, type CSSProperties, type FormEvent } from 'react'
import { diffDays, formatDate } from '../lib/dates'
import { GOAL_GRADIENT, nextStep } from '../lib/goals'
import { plural } from '../lib/text'
import { GOAL_CATEGORIES, GOAL_CATEGORY_LABEL, type Goal, type GoalCategory } from '../lib/types'
import { useStore } from '../state/StoreContext'
import { Dialog } from './Dialog'
import { ProgressRing, useSmoothNavigate } from './motion'

// oxlint-disable-next-line react/only-export-components
export const CATEGORY_ICON: Record<GoalCategory, LucideIcon> = {
  home: House,
  car: CarFront,
  finance: PiggyBank,
  health: HeartPulse,
  family: Users,
  work: Briefcase,
  travel: Plane,
  other: Sparkles,
}

/** Lokálna adresa fotky z úložiska; kým sa načíta, vracia undefined. */
// oxlint-disable-next-line react/only-export-components
export function useStoredImage(path: string | null | undefined): string | undefined {
  const { store } = useStore()
  const ready = path ? store.imageUrlSync(path) : undefined
  const [loaded, setLoaded] = useState<{ path: string; url: string } | null>(null)

  useEffect(() => {
    if (!path || ready) return
    let alive = true
    store
      .imageUrl(path)
      .then((url) => {
        if (alive) setLoaded({ path, url })
      })
      .catch(() => {})
    return () => {
      alive = false
    }
  }, [path, ready, store])

  return ready ?? (loaded && loaded.path === path ? loaded.url : undefined)
}

/** Obrázok, ktorý sa po načítaní plynulo objaví. */
export function FadeImage({ src, alt = '', className = '' }: { src: string; alt?: string; className?: string }) {
  return (
    <img
      src={src}
      alt={alt}
      draggable={false}
      className={`img-fade ${className}`}
      ref={(el) => {
        if (el?.complete && el.naturalWidth > 0) el.dataset.loaded = 'true'
      }}
      onLoad={(e) => {
        e.currentTarget.dataset.loaded = 'true'
      }}
    />
  )
}

/** Titulná fotka cieľa; bez fotky farebný prechod s ikonou kategórie. */
export function GoalCover({
  goal,
  className = '',
  kenburns = false,
  shared = true,
}: {
  goal: Goal
  className?: string
  kenburns?: boolean
  /** Fotka sa pri prechode na detail plynulo presunie (jedna taká na stránke). */
  shared?: boolean
}) {
  const { index } = useStore()
  const image = goal.cover_image_id ? index.imageById.get(goal.cover_image_id) : undefined
  const url = useStoredImage(image?.storage_path)
  const [g1, g2] = GOAL_GRADIENT[goal.category]
  const Icon = CATEGORY_ICON[goal.category]
  return (
    <div
      className={`goal-media relative isolate overflow-hidden ${className}`}
      style={shared ? ({ viewTransitionName: `goal-${goal.id}` } as CSSProperties) : undefined}
    >
      <div className="aurora absolute inset-0 -z-10" style={{ '--g1': g1, '--g2': g2 } as CSSProperties} />
      {!image && (
        <Icon
          aria-hidden
          strokeWidth={1.25}
          className="absolute -bottom-[12%] -right-[6%] -z-10 size-[58%] rotate-[-8deg] text-white/15"
        />
      )}
      {url && <FadeImage src={url} className={`absolute inset-0 size-full object-cover ${kenburns ? 'kenburns' : ''}`} />}
    </div>
  )
}

// oxlint-disable-next-line react/only-export-components
export function countdownLabel(target: string, today: string): string {
  const days = diffDays(target, today)
  if (days === 0) return 'termín je dnes'
  if (days > 0) return `${plural(days, 'ostáva', 'ostávajú', 'ostáva')} ${days} ${plural(days, 'deň', 'dni', 'dní')}`
  return `${-days} ${plural(-days, 'deň', 'dni', 'dní')} po termíne`
}

export function GoalCard({ goal, order = 0, className = '' }: { goal: Goal; order?: number; className?: string }) {
  const { index, today } = useStore()
  const go = useSmoothNavigate()
  const progress = index.goalProgress.get(goal.id)
  const upcoming = nextStep(index.stepsByGoal.get(goal.id) ?? [])
  const done = goal.status === 'done'
  const percent = progress?.percent ?? 0
  const href = `/ciele/${goal.id}`

  return (
    <a
      href={`#${href}`}
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return
        e.preventDefault()
        go(href)
      }}
      className={`goal-card rise group relative block overflow-hidden rounded-3xl text-white shadow-sm ${className}`}
      style={{ '--i': order } as CSSProperties}
    >
      <GoalCover goal={goal} className="aspect-[4/3] w-full" />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-black/10" />
      <div className="absolute inset-x-0 top-0 flex items-start justify-between gap-3 p-4">
        <span className="chip bg-white/20 text-white backdrop-blur-md">{GOAL_CATEGORY_LABEL[goal.category]}</span>
        <ProgressRing percent={percent} size={52} stroke={4.5} label={`Splnené na ${percent} %`} className="drop-shadow">
          {done ? (
            <Trophy size={18} aria-hidden />
          ) : (
            <span className="text-[0.78rem] font-extrabold tabular-nums">{percent}%</span>
          )}
        </ProgressRing>
      </div>
      <div className="absolute inset-x-0 bottom-0 p-4">
        <h3 className="text-balance text-lg font-extrabold leading-snug tracking-tight drop-shadow">{goal.title}</h3>
        <p className="mt-1 truncate text-[0.82rem] font-medium text-white/80">
          {done
            ? 'Splnené'
            : upcoming
              ? `Ďalší krok: ${upcoming.title}`
              : progress && progress.totalSteps === 0
                ? 'Pridajte prvé kroky'
                : 'Všetky kroky sú hotové'}
        </p>
        {goal.target_date && !done && (
          <p className="mt-2 flex items-center gap-1.5 text-xs font-semibold text-white/70">
            <CalendarDays size={13} aria-hidden />
            {formatDate(goal.target_date)} · {countdownLabel(goal.target_date, today)}
          </p>
        )}
      </div>
    </a>
  )
}

/** Formulár nového cieľa alebo úprava existujúceho. */
export function GoalDialog({
  goal,
  defaultYear,
  onClose,
  onCreated,
}: {
  goal?: Goal
  defaultYear: number
  onClose: () => void
  onCreated?: (goal: Goal) => void
}) {
  const { store } = useStore()
  const [title, setTitle] = useState(goal?.title ?? '')
  const [category, setCategory] = useState<GoalCategory>(goal?.category ?? 'other')
  const [year, setYear] = useState(String(goal?.year ?? defaultYear))
  const [target, setTarget] = useState(goal?.target_date ?? '')
  const [why, setWhy] = useState(goal?.why ?? '')

  const yearNumber = Number(year)
  const valid = title.trim().length > 0 && Number.isInteger(yearNumber) && yearNumber >= 2000 && yearNumber <= 2100

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!valid) return
    const values = {
      title: title.trim(),
      category,
      year: yearNumber,
      target_date: target || null,
      why: why.trim(),
    }
    if (goal) {
      store.updateGoal(goal.id, values)
      onClose()
    } else {
      const created = store.addGoal(values)
      onClose()
      onCreated?.(created)
    }
  }

  return (
    <Dialog
      open
      onClose={onClose}
      title={goal ? 'Upraviť cieľ' : 'Nový cieľ'}
      footer={
        <>
          <button type="button" className="btn ml-auto" onClick={onClose}>
            Zrušiť
          </button>
          <button type="submit" form="goal-form" className="btn btn-primary" disabled={!valid}>
            {goal ? 'Uložiť' : 'Pridať cieľ'}
          </button>
        </>
      }
    >
      <form id="goal-form" onSubmit={submit} className="space-y-4">
        <div>
          <label className="label" htmlFor="goal-title">
            Čo chcete dosiahnuť
          </label>
          <input
            id="goal-title"
            className="field"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="napr. Dokončenie domu"
            maxLength={200}
            autoFocus
            required
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label" htmlFor="goal-category">
              Oblasť
            </label>
            <select
              id="goal-category"
              className="field"
              value={category}
              onChange={(e) => setCategory(e.target.value as GoalCategory)}
            >
              {GOAL_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {GOAL_CATEGORY_LABEL[c]}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="goal-year">
              Rok
            </label>
            <input
              id="goal-year"
              type="number"
              inputMode="numeric"
              min={2000}
              max={2100}
              className="field"
              value={year}
              onChange={(e) => setYear(e.target.value)}
              required
            />
          </div>
        </div>
        <div>
          <label className="label" htmlFor="goal-target">
            Cieľový dátum (nepovinné)
          </label>
          <input id="goal-target" type="date" className="field" value={target} onChange={(e) => setTarget(e.target.value)} />
        </div>
        <div>
          <label className="label" htmlFor="goal-why">
            Prečo je to pre vás dôležité (nepovinné)
          </label>
          <textarea id="goal-why" className="field min-h-20" value={why} onChange={(e) => setWhy(e.target.value)} />
        </div>
      </form>
    </Dialog>
  )
}
