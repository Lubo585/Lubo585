// Rozpočet dokončenia aparthotela po oddieloch. Kým nie je položkový rozpočet
// k projektovej dokumentácii, stavebná cena na m² hrubej plochy sa medzi oddiely
// rozdeľuje orientačnými podielmi – všetky položky sú preto označené ako odhad (O).

import type { BoqItem, BoqSection, ID } from '../types'

export type PhaseKey = 'sanacia' | 'envelope' | 'mep' | 'interior' | 'lifts' | 'site' | 'fitout'

export interface BudgetBasis {
  /** Hrubá podlažná plocha, na ktorú sa vzťahuje stavebná cena (m²). */
  gfa: number
  /** Stavebná rekonštrukcia a dokončenie (€/m² bez DPH). */
  buildPerM2: number
  /** Vybavenie wellness, recepcie a reštaurácie (€). */
  commonFitout: number
  /** Vonkajšie úpravy, parkovisko a prípojky (€). */
  siteWorks: number
}

interface SectionSeed {
  code: string
  name: string
  sharePct: number
  phase: PhaseKey
}

/** Podiely stavebnej ceny – súčet je 100 %. */
const BUILDING: SectionSeed[] = [
  { code: '01', name: 'Sanácia skeletu, búracie a prípravné práce', sharePct: 8, phase: 'sanacia' },
  { code: '02', name: 'Strecha, terasy a hydroizolácie', sharePct: 7, phase: 'envelope' },
  { code: '03', name: 'Fasáda, zateplenie a obklady', sharePct: 13, phase: 'envelope' },
  { code: '04', name: 'Výplne otvorov', sharePct: 9, phase: 'envelope' },
  { code: '05', name: 'Priečky, omietky a potery', sharePct: 12, phase: 'interior' },
  { code: '06', name: 'Povrchy, obklady, dlažby a dvere', sharePct: 14, phase: 'interior' },
  { code: '07', name: 'Zdravotechnika a kúpeľne', sharePct: 10, phase: 'mep' },
  { code: '08', name: 'Vykurovanie, vetranie a chladenie', sharePct: 11, phase: 'mep' },
  { code: '09', name: 'Elektroinštalácia a slaboprúd', sharePct: 10, phase: 'mep' },
  { code: '10', name: 'Výťahy', sharePct: 3, phase: 'lifts' },
  { code: '11', name: 'Požiarna ochrana a bezpečnosť', sharePct: 3, phase: 'mep' },
]

const SITE: { code: string; name: string; sharePct: number }[] = [
  { code: '21', name: 'Parkovisko a spevnené plochy', sharePct: 55 },
  { code: '22', name: 'Prípojky – revízia a sprevádzkovanie', sharePct: 25 },
  { code: '23', name: 'Terénne a sadové úpravy', sharePct: 20 },
]

export function generateBoq(b: BudgetBasis, phaseIds: Record<PhaseKey, ID>): { sections: BoqSection[]; items: BoqItem[] } {
  const sections: BoqSection[] = []
  const items: BoqItem[] = []
  const sec = (code: string, name: string, scope: BoqSection['scope'], phase: PhaseKey): ID => {
    const id = `sec_${code}`
    sections.push({ id, code, name, scope, phaseId: phaseIds[phase] })
    return id
  }
  const item = (sectionId: ID, code: string, name: string, unit: string, qty: number, unitPrice: number, note: string) => {
    items.push({ id: `boq_${code}`, sectionId, code, name, unit, qty, unitPrice: Math.round(unitPrice * 100) / 100, source: 'O', note })
  }
  for (const s of BUILDING) {
    const id = sec(s.code, s.name, 'building', s.phase)
    item(id, `${s.code}.1`, s.name, 'm²', b.gfa, (b.buildPerM2 * s.sharePct) / 100, `Orientačný podiel ${s.sharePct} % zo stavebnej ceny na m²; nahradiť položkami rozpočtu.`)
  }
  const fit = sec('20', 'Vybavenie wellness, recepcie a reštaurácie', 'site', 'fitout')
  item(fit, '20.1', 'Vybavenie spoločných priestorov', 'súbor', 1, b.commonFitout, 'Odhad; spresniť podľa projektu interiéru a technológie wellness.')
  for (const s of SITE) {
    const id = sec(s.code, s.name, 'site', 'site')
    item(id, `${s.code}.1`, s.name, 'súbor', 1, (b.siteWorks * s.sharePct) / 100, `Orientačný podiel ${s.sharePct} % z odhadu vonkajších úprav.`)
  }
  return { sections, items }
}
