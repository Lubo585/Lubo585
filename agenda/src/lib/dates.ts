// Termíny sú kalendárne dni vo formáte RRRR-MM-DD (bez času a časového pásma),
// takže sa dajú porovnávať ako reťazce.

const DAY_MS = 86_400_000

export function toDateStr(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export function todayStr(): string {
  return toDateStr(new Date())
}

export function parseDate(s: string): Date {
  const [y, m, d] = s.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export function addDays(s: string, days: number): string {
  const d = parseDate(s)
  d.setDate(d.getDate() + days)
  return toDateStr(d)
}

/** Počet dní od `b` do `a` (kladné = `a` je neskôr). */
export function diffDays(a: string, b: string): number {
  return Math.round((parseDate(a).getTime() - parseDate(b).getTime()) / DAY_MS)
}

export function endOfMonth(s: string): string {
  const d = parseDate(s)
  return toDateStr(new Date(d.getFullYear(), d.getMonth() + 1, 0))
}

export type DueBucket = 'overdue' | 'today' | 'soon' | 'later' | 'none'

/** Zaradenie termínu voči dnešku. „soon“ = zajtra až o 7 dní. */
export function dueBucket(due: string | null, today: string): DueBucket {
  if (!due) return 'none'
  if (due < today) return 'overdue'
  if (due === today) return 'today'
  if (due <= addDays(today, 7)) return 'soon'
  return 'later'
}

const fmtShort = new Intl.DateTimeFormat('sk-SK', { day: 'numeric', month: 'numeric' })
const fmtFull = new Intl.DateTimeFormat('sk-SK', { day: 'numeric', month: 'numeric', year: 'numeric' })
const fmtWeekday = new Intl.DateTimeFormat('sk-SK', { weekday: 'short' })
const fmtLong = new Intl.DateTimeFormat('sk-SK', { weekday: 'long', day: 'numeric', month: 'long' })

export function formatDate(s: string): string {
  return fmtFull.format(parseDate(s))
}

/** Krátky ľudský zápis termínu: Dnes, Zajtra, „št 31. 12.“, „14. 1. 2027“. */
export function formatDue(due: string, today: string): string {
  const diff = diffDays(due, today)
  if (diff === 0) return 'Dnes'
  if (diff === 1) return 'Zajtra'
  if (diff === -1) return 'Včera'
  const d = parseDate(due)
  if (diff > 1 && diff < 7) return `${fmtWeekday.format(d)} ${fmtShort.format(d)}`
  return due.slice(0, 4) === today.slice(0, 4) ? fmtShort.format(d) : fmtFull.format(d)
}

export function formatLongDate(s: string): string {
  const text = fmtLong.format(parseDate(s))
  return text.charAt(0).toUpperCase() + text.slice(1)
}

export function formatDateTime(iso: string): string {
  return fmtFull.format(new Date(iso))
}
