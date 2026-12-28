import { ChevronRight, type LucideIcon } from 'lucide-react'
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { Link } from 'react-router'
import { initials, nameHue } from '../lib/debts'
import { formatMoney } from '../lib/money'

/** Veľký nadpis stránky v štýle iOS, s voliteľným tlačidlom vpravo. */
export function LargeTitle({ title, subtitle, action }: { title: string; subtitle?: ReactNode; action?: ReactNode }) {
  return (
    <div className="rise mb-5 flex items-end justify-between gap-3">
      <div className="min-w-0">
        <h1 className="large-title">{title}</h1>
        {subtitle && <p className="mt-1 text-[0.95rem] text-muted">{subtitle}</p>}
      </div>
      {action && <div className="flex-none pb-0.5">{action}</div>}
    </div>
  )
}

/** Prepínač s posuvným „palcom“ ako v iOS. */
export function Segmented<T extends string>({
  value,
  onChange,
  options,
  label,
  className = '',
}: {
  value: T
  onChange: (next: T) => void
  options: { value: T; label: ReactNode }[]
  label: string
  className?: string
}) {
  const at = Math.max(0, options.findIndex((o) => o.value === value))
  return (
    <div
      role="group"
      aria-label={label}
      className={`segmented ${className}`}
      style={{ '--n': options.length, '--i': at } as CSSProperties}
    >
      <span className="segmented-thumb" aria-hidden />
      {options.map((option) => (
        <button key={option.value} type="button" aria-pressed={option.value === value} onClick={() => onChange(option.value)}>
          {option.label}
        </button>
      ))}
    </div>
  )
}

/** Vypínač v štýle iOS. */
export function Switch({ checked, onChange, label }: { checked: boolean; onChange: (next: boolean) => void; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={checked} aria-label={label} className="switch" onClick={() => onChange(!checked)}>
      <span aria-hidden />
    </button>
  )
}

/** Farebný krúžok s iniciálami. */
export function Avatar({ name, className = '' }: { name: string; className?: string }) {
  const hue = nameHue(name)
  return (
    <span
      aria-hidden
      className={`flex size-11 flex-none items-center justify-center rounded-full text-[0.95rem] font-bold text-white ${className}`}
      style={{ background: `linear-gradient(145deg, hsl(${hue} 68% 58%), hsl(${(hue + 28) % 360} 72% 42%))` }}
    >
      {initials(name)}
    </span>
  )
}

/** Suma, ktorá sa pri zmene plynulo dopočíta. */
export function MoneyCount({ value, className = '' }: { value: number; className?: string }) {
  const [shown, setShown] = useState(0)
  const current = useRef(0)

  useEffect(() => {
    const from = current.current
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const duration = still ? 0 : 1100
    const started = performance.now()
    let frame = requestAnimationFrame(function tick(time) {
      const k = duration === 0 ? 1 : Math.min(1, (time - started) / duration)
      const eased = 1 - (1 - k) ** 4
      const next = k === 1 ? value : from + (value - from) * eased
      current.current = next
      setShown(next)
      if (k < 1) frame = requestAnimationFrame(tick)
    })
    return () => cancelAnimationFrame(frame)
  }, [value])

  return <span className={`tabular-nums ${className}`}>{formatMoney(shown)}</span>
}

/** Riadok zoznamu, ktorý vedie na inú stránku (ikona, názov, šípka). */
export function LinkRow({ to, icon: Icon, tint, title, detail }: { to: string; icon: LucideIcon; tint: string; title: string; detail?: string }) {
  return (
    <Link to={to} className="inset-row">
      <span className="flex size-9 flex-none items-center justify-center rounded-[0.6rem] text-white" style={{ background: tint }}>
        <Icon size={19} aria-hidden />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-semibold">{title}</span>
        {detail && <span className="block truncate text-sm text-muted">{detail}</span>}
      </span>
      <ChevronRight size={18} className="flex-none text-muted/70" aria-hidden />
    </Link>
  )
}
