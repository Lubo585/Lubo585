import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { useNavigate } from 'react-router'

function prefersReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

/** Kruhový ukazovateľ percent. Pri zobrazení sa plynulo „natiahne“ od nuly. */
export function ProgressRing({
  percent,
  size = 56,
  stroke = 5,
  label,
  className = '',
  children,
}: {
  percent: number
  size?: number
  stroke?: number
  label: string
  className?: string
  children?: ReactNode
}) {
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  return (
    <span
      className={`relative inline-flex flex-none items-center justify-center ${className}`}
      style={{ width: size, height: size }}
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={percent}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="currentColor" strokeOpacity={0.18} strokeWidth={stroke} />
        <circle
          className="ring-value"
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="currentColor"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - Math.min(100, Math.max(0, percent)) / 100)}
          style={{ '--c': c } as CSSProperties}
        />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center">{children}</span>
    </span>
  )
}

/** Číslo, ktoré sa pri zmene plynulo dopočíta na novú hodnotu. */
export function CountUp({ value, className = '' }: { value: number; className?: string }) {
  const [shown, setShown] = useState(0)
  const current = useRef(0)

  useEffect(() => {
    const from = current.current
    const duration = prefersReducedMotion() ? 0 : 900
    const started = performance.now()
    let frame = requestAnimationFrame(function tick(time) {
      const k = duration === 0 ? 1 : Math.min(1, (time - started) / duration)
      const eased = 1 - (1 - k) ** 3
      const next = Math.round(from + (value - from) * eased)
      current.current = next
      setShown(next)
      if (k < 1) frame = requestAnimationFrame(tick)
    })
    return () => cancelAnimationFrame(frame)
  }, [value])

  return <span className={`tabular-nums ${className}`}>{shown}</span>
}

/** Obsah, ktorý sa jemne vynorí, keď sa pri posúvaní dostane na obrazovku. */
export function Reveal({ children, index = 0, className = '' }: { children: ReactNode; index?: number; className?: string }) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (typeof IntersectionObserver === 'undefined') {
      el.dataset.visible = 'true'
      return
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          el.dataset.visible = 'true'
          observer.disconnect()
        }
      },
      { rootMargin: '0px 0px -6% 0px' },
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  return (
    <div ref={ref} className={`reveal ${className}`} style={{ '--i': index } as CSSProperties}>
      {children}
    </div>
  )
}

// Plynulý prechod medzi stránkami (View Transitions): prehliadač odfotí starú obrazovku,
// počká, kým React vykreslí novú, a potom medzi nimi animuje – fotka cieľa sa „presunie“ na nové miesto.
let routeCommitted: (() => void) | null = null

/** Volá rozloženie stránky po každom vykreslení novej adresy. */
// oxlint-disable-next-line react/only-export-components
export function notifyRouteCommitted() {
  routeCommitted?.()
  routeCommitted = null
}

// oxlint-disable-next-line react/only-export-components
export function useSmoothNavigate() {
  const navigate = useNavigate()
  return useCallback(
    (to: string) => {
      if (prefersReducedMotion() || typeof document.startViewTransition !== 'function') {
        void navigate(to)
        return
      }
      document.startViewTransition(
        () =>
          new Promise<void>((resolve) => {
            const fallback = setTimeout(resolve, 400)
            routeCommitted = () => {
              clearTimeout(fallback)
              resolve()
            }
            void navigate(to)
          }),
      )
    },
    [navigate],
  )
}
