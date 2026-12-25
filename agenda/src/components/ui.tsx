import { CalendarDays, Check, TriangleAlert } from 'lucide-react'
import type { ReactNode } from 'react'
import { dueBucket, formatDue } from '../lib/dates'
import { PRIORITY_LABEL, PROJECT_STATUS_LABEL, type Priority, type ProjectStatus } from '../lib/types'

export function ProgressBar({ percent, className = '' }: { percent: number; className?: string }) {
  return (
    <div
      className={`h-1.5 overflow-hidden rounded-full bg-sunken ${className}`}
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={percent}
    >
      <div
        className={`h-full rounded-full transition-[width] duration-300 ${percent >= 100 ? 'bg-ok' : 'bg-accent'}`}
        style={{ width: `${percent}%` }}
      />
    </div>
  )
}

export function Percent({ value, className = '' }: { value: number; className?: string }) {
  return <span className={`tabular-nums ${className}`}>{value}&nbsp;%</span>
}

/** Okrúhle zaškrtávacie pole s dostatočne veľkou dotykovou plochou. */
export function CheckCircle({
  checked,
  onToggle,
  label,
  size = 'md',
}: {
  checked: boolean
  onToggle: () => void
  label: string
  size?: 'sm' | 'md' | 'lg'
}) {
  const box = size === 'lg' ? 'size-7' : size === 'sm' ? 'size-[1.15rem]' : 'size-[1.35rem]'
  const icon = size === 'lg' ? 18 : size === 'sm' ? 12 : 14
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-label={label}
      onClick={(e) => {
        e.stopPropagation()
        onToggle()
      }}
      className="group -m-2 flex flex-none items-center justify-center rounded-full p-2"
    >
      <span
        className={`flex ${box} items-center justify-center rounded-full border-[1.5px] transition-colors ${
          checked
            ? 'border-accent bg-accent text-accent-ink'
            : 'border-muted/60 bg-surface text-transparent group-hover:border-accent group-hover:text-accent/50'
        }`}
      >
        <Check size={icon} strokeWidth={3} aria-hidden />
      </span>
    </button>
  )
}

export function DueBadge({ due, today, done = false }: { due: string | null; today: string; done?: boolean }) {
  if (!due) return null
  const bucket = done ? 'later' : dueBucket(due, today)
  const text = formatDue(due, today)
  if (bucket === 'overdue') {
    return (
      <span className="chip bg-danger-soft text-danger">
        <TriangleAlert size={12} aria-hidden />
        Po termíne · {text}
      </span>
    )
  }
  if (bucket === 'today') {
    return (
      <span className="chip bg-warn-soft text-warn">
        <CalendarDays size={12} aria-hidden />
        {text}
      </span>
    )
  }
  return (
    <span className="inline-flex items-center gap-1 whitespace-nowrap text-xs font-medium text-muted">
      <CalendarDays size={12} aria-hidden />
      {text}
    </span>
  )
}

export function PriorityBadge({ priority }: { priority: Priority }) {
  if (priority === 'medium') return null
  return (
    <span className={`chip ${priority === 'high' ? 'bg-danger-soft text-danger' : 'bg-sunken text-muted'}`}>
      {priority === 'high' ? 'Vysoká priorita' : `${PRIORITY_LABEL[priority]} priorita`}
    </span>
  )
}

export function ProjectStatusChip({ status }: { status: ProjectStatus }) {
  const tone =
    status === 'active' ? 'bg-accent-soft text-accent' : status === 'done' ? 'bg-ok-soft text-ok' : 'bg-sunken text-muted'
  return <span className={`chip ${tone}`}>{PROJECT_STATUS_LABEL[status]}</span>
}

export function Dot({ color, className = '' }: { color: string; className?: string }) {
  return <span className={`inline-block size-2.5 flex-none rounded-full ${className}`} style={{ background: color }} aria-hidden />
}

export function EmptyState({ title, text, action }: { title: string; text?: string; action?: ReactNode }) {
  return (
    <div className="card flex flex-col items-center gap-2 px-6 py-10 text-center">
      <p className="font-semibold">{title}</p>
      {text && <p className="max-w-sm text-sm text-muted">{text}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  )
}

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">
        <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
        {subtitle && <p className="mt-0.5 text-sm text-muted">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-none items-center gap-2">{actions}</div>}
    </div>
  )
}
