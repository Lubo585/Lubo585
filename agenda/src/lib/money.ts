const fmt = new Intl.NumberFormat('sk-SK', { style: 'currency', currency: 'EUR' })
const fmtWhole = new Intl.NumberFormat('sk-SK', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 })

/** Suma v eurách po slovensky: „1 234,50 €“. */
export function formatMoney(value: number): string {
  return fmt.format(value)
}

/** Suma bez centov – na veľké prehľadové čísla. */
export function formatMoneyWhole(value: number): string {
  return fmtWhole.format(value)
}

/** Zaokrúhlenie na centy bez chýb binárnej aritmetiky. */
export function roundCents(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100
}

/**
 * Prečíta sumu zadanú ľudsky: „1 234,50“, „1234.5“, „1.234,50 €“.
 * Vráti null, ak sa text nedá pochopiť ako nezáporné číslo.
 */
export function parseAmount(text: string): number | null {
  let s = text.replace(/[\s\u00a0\u202f€%]/g, '')
  if (s === '') return null
  const comma = s.lastIndexOf(',')
  const dot = s.lastIndexOf('.')
  if (comma >= 0 && dot >= 0) {
    // Oba znaky naraz: ten neskorší je desatinný, druhý oddeľuje tisíce.
    s = comma > dot ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, '')
  } else if (comma >= 0) {
    s = s.replace(',', '.')
  }
  if (!/^\d+(\.\d+)?$/.test(s)) return null
  const value = Number(s)
  return Number.isFinite(value) ? value : null
}

/** Číslo do vstupného poľa: „1234,5“ bez zbytočných núl. */
export function amountInput(value: number): string {
  return value === 0 ? '' : String(roundCents(value)).replace('.', ',')
}
