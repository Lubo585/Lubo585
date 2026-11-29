// Prevádzkový model aparthotela: z obsadenosti a ceny za noc počíta tržby a prevádzkový
// zisk, z neho únosnú pôžičku pri danom úroku a hodnotu hotového objektu výnosovou metódou.

import type { HotelAssumptions, HotelScenario, ProjectData } from '../types'
import type { Results } from './calc'

export const DEFAULT_HOTEL: HotelAssumptions = {
  scenarios: [
    { id: 'hs_stress', name: 'Stresový', occupancyPct: 31.2, adr: 65, marginPct: 35 },
    { id: 'hs_low', name: 'Opatrný', occupancyPct: 35, adr: 65, marginPct: 35 },
    { id: 'hs_base', name: 'Základný', occupancyPct: 45, adr: 75, marginPct: 40 },
    { id: 'hs_high', name: 'Optimistický', occupancyPct: 55, adr: 85, marginPct: 43 },
  ],
  baseScenarioId: 'hs_base',
  extrasPct: 10,
  interestCover: 1.2,
  loanRates: [8, 10, 12],
  capRates: [7, 8, 9],
  loanAmount: 0,
  loanInterestPct: 10,
}

export function hotelAssumptions(data: ProjectData): HotelAssumptions {
  const h = data.settings.hotel
  if (!h || !Array.isArray(h.scenarios) || h.scenarios.length === 0) return DEFAULT_HOTEL
  return { ...DEFAULT_HOTEL, ...h }
}

export interface HotelRow {
  scenario: HotelScenario
  nights: number // predané noci za rok
  roomRevenue: number // tržby z ubytovania bez DPH
  revenue: number // tržby spolu vrátane doplnkových služieb
  ebitda: number
  /** Únosná pôžička pre každú sadzbu z `loanRates`. */
  loanCapacity: number[]
  /** Hodnota hotového objektu pre každú mieru z `capRates`. */
  value: number[]
}

export interface HotelResult {
  a: HotelAssumptions
  units: number
  capacityNights: number
  rows: HotelRow[]
  base: HotelRow
  /** Náklady na dokončenie bez hodnoty nehnuteľnosti a bez financovania. */
  completion: number
  /** Hodnota nehnuteľnosti vloženej do projektu (skupina nákladov Pozemok a nehnuteľnosť). */
  property: number
  /** Dokončenie + nehnuteľnosť, bez financovania. */
  invested: number
  /** Základný prevádzkový zisk k investícii v %. */
  yieldOnCost: number
  /** Rozpätie hodnoty v základnom scenári cez všetky výnosové miery. */
  baseValue: { min: number; max: number }
  /** Hodnota v základnom scenári pri strednej výnosovej miere mínus náklady na dokončenie. */
  valueGap: number
  /** Ročný úrok požadovanej pôžičky a jeho krytie základným prevádzkovým ziskom. */
  loan: { amount: number; interest: number; cover: number | null; ltc: number }
}

const pos = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) ? Math.max(0, v) : 0)

export function scenarioRow(sc: HotelScenario, units: number, a: HotelAssumptions): HotelRow {
  const nights = Math.round(units * 365 * (pos(sc.occupancyPct) / 100))
  const roomRevenue = nights * pos(sc.adr)
  const revenue = roomRevenue * (1 + pos(a.extrasPct) / 100)
  const ebitda = revenue * (pos(sc.marginPct) / 100)
  const cover = Math.max(0.01, pos(a.interestCover))
  return {
    scenario: sc,
    nights,
    roomRevenue,
    revenue,
    ebitda,
    loanCapacity: a.loanRates.map((rate) => (pos(rate) > 0 ? ebitda / cover / (rate / 100) : 0)),
    value: a.capRates.map((rate) => (pos(rate) > 0 ? ebitda / (rate / 100) : 0)),
  }
}

export function hotelModel(data: ProjectData, r: Results): HotelResult {
  const a = hotelAssumptions(data)
  const units = data.units.length
  const rows = a.scenarios.map((sc) => scenarioRow(sc, units, a))
  const base = rows.find((x) => x.scenario.id === a.baseScenarioId) ?? rows[Math.min(rows.length - 1, 2)] ?? rows[0]
  const property = r.costs.groups.find((g) => g.id === 'land')?.plan ?? 0
  const invested = r.costs.total
  const completion = invested - property
  const values = base.value.filter((v) => v > 0)
  const mid = base.value[Math.floor(base.value.length / 2)] ?? 0
  const interest = (pos(a.loanAmount) * pos(a.loanInterestPct)) / 100
  return {
    a,
    units,
    capacityNights: units * 365,
    rows,
    base,
    completion,
    property,
    invested,
    yieldOnCost: invested > 0 ? (base.ebitda / invested) * 100 : 0,
    baseValue: { min: values.length ? Math.min(...values) : 0, max: values.length ? Math.max(...values) : 0 },
    valueGap: mid - completion,
    loan: { amount: pos(a.loanAmount), interest, cover: interest > 0 ? base.ebitda / interest : null, ltc: completion > 0 ? (pos(a.loanAmount) / completion) * 100 : 0 },
  }
}
