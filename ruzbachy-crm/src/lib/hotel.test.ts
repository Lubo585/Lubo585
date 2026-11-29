import { describe, expect, it } from 'vitest'
import { DEMO_PARAMS } from '../data/demo'
import { createProject } from '../data/templates'
import { compute, NO_ADJ } from './calc'
import { DEFAULT_HOTEL, hotelModel, scenarioRow } from './hotel'

const TODAY = '2026-11-15'
const project = () => createProject({ ...DEMO_PARAMS, startMonth: '2026-11' }, TODAY)

describe('prevádzkový model aparthotela', () => {
  it('scenár: noci, tržby, EBITDA, únosná pôžička a hodnota', () => {
    const base = DEFAULT_HOTEL.scenarios.find((s) => s.id === 'hs_base')!
    const row = scenarioRow(base, 101, DEFAULT_HOTEL)
    // 101 × 365 × 45 % = 16 589 nocí; × 75 € = 1 244 175; + 10 % = 1 368 592,50; × 40 % = 547 437
    expect(row.nights).toBe(16_589)
    expect(row.roomRevenue).toBe(1_244_175)
    expect(row.revenue).toBeCloseTo(1_368_592.5, 6)
    expect(row.ebitda).toBeCloseTo(547_437, 6)
    // pri 10 % a krytí 1,2× unesie 4,56 mil. €; pri výnosovej miere 8 % má hodnotu 6,84 mil. €
    expect(row.loanCapacity[1]).toBeCloseTo(547_437 / 1.2 / 0.1, 4)
    expect(row.value[1]).toBeCloseTo(547_437 / 0.08, 4)
  })

  it('stresový scenár stojí na celoštátnej priemernej obsadenosti', () => {
    const row = scenarioRow(DEFAULT_HOTEL.scenarios[0], 101, DEFAULT_HOTEL)
    expect(row.nights).toBe(11_502)
    expect(Math.round(row.ebitda / 1000)).toBe(288)
  })

  it('investícia = dokončenie + nehnuteľnosť a výnos sa počíta k nej', () => {
    const d = project()
    const r = compute(d, NO_ADJ, { today: TODAY })
    const m = hotelModel(d, r)
    expect(m.units).toBe(d.units.length)
    expect(m.completion + m.property).toBeCloseTo(r.costs.total, 6)
    expect(m.property).toBeCloseTo(2500 * 90 + 450_000, 6)
    expect(m.yieldOnCost).toBeCloseTo((m.base.ebitda / r.costs.total) * 100, 6)
    expect(m.loan.cover).toBeNull()
  })

  it('zadaná pôžička dá krytie úrokov', () => {
    const d = project()
    d.settings.hotel = { ...d.settings.hotel!, loanAmount: 1_000_000, loanInterestPct: 10 }
    const m = hotelModel(d, compute(d, NO_ADJ, { today: TODAY }))
    expect(m.loan.interest).toBe(100_000)
    expect(m.loan.cover).toBeCloseTo(m.base.ebitda / 100_000, 6)
  })

  it('rozpočet dokončenia sedí na vstupy: stavba, vybavenie, zariadenie, projekt a rezerva', () => {
    const d = project()
    const r = compute(d, NO_ADJ, { today: TODAY })
    const p = DEMO_PARAMS.rates
    const construction = DEMO_PARAMS.building.grossFloorArea * p.buildPerM2 + p.commonFitout + p.siteWorks
    const fitout = d.units.length * p.fitoutPerUnit
    const soft = (construction * p.softPct) / 100
    const reserve = Math.round(((construction + fitout + soft) * p.contingencyPct) / 100)
    expect(r.costs.construction).toBeCloseTo(construction, 2)
    expect(hotelModel(d, r).completion).toBeCloseTo(construction + fitout + soft + reserve, 2)
  })

  it('apartmány podlažia vyčerpajú jeho ubytovaciu plochu', () => {
    const d = project()
    for (const f of DEMO_PARAMS.floors) {
      const units = d.units.filter((u) => u.floor === f.floor)
      expect(units.length).toBe(f.studios + f.oneBed)
      expect(units.reduce((a, u) => a + u.interior, 0)).toBeCloseTo(f.area, 0)
    }
  })
})

describe('presný zoznam jednotiek a pravidlá cenníka', () => {
  it('zadané jednotky nahradia odvodené a cena ide len z plochy interiéru', () => {
    const d = createProject(
      {
        ...DEMO_PARAMS,
        startMonth: '2026-11',
        units: [
          { no: '201', floor: 2, bedrooms: 0, area: 28.9, balcony: 4 },
          { no: '213', floor: 2, bedrooms: 1, area: 42 },
        ],
        pricing: { floorAdjPct: [0, 0, 0], roundTo: 100, balconyCoef: 0 },
        rates: { ...DEMO_PARAMS.rates, basePricePerM2: 4800 },
      },
      TODAY,
    )
    const r = compute(d, NO_ADJ, { today: TODAY })
    expect(d.units.map((u) => u.label)).toEqual(['201', '213'])
    expect(r.units[0].list).toBe(138_700) // 28,9 × 4 800 = 138 720 → na stovky
    expect(r.units[1].list).toBe(201_600)
  })
})
