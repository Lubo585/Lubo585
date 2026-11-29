// Vytvorenie projektu aparthotela z parametrov: apartmány po podlažiach, rozpočet
// dokončenia, harmonogram, kontrolný zoznam povolení (Slovensko), register rizík a úlohy.
// Šablóny sú všeobecné – konkrétne (dôverné) údaje projektu prichádzajú v `ProjectParams`.

import type {
  Contact,
  CostItem,
  DocItem,
  HotelAssumptions,
  ID,
  MediaItem,
  Parcel,
  PermitItem,
  Phase,
  ProjectData,
  ProjectInfo,
  Risk,
  Settings,
  Task,
  TechParam,
  Tender,
  Unit,
} from '../types'
import { DEFAULT_HOTEL, scenarioRow } from '../lib/hotel'
import { generateBoq, type PhaseKey } from './boqTemplate'

/** Jedno podlažie: počet apartmánov podľa typu a ubytovacia plocha, z ktorej sa odvodia ich veľkosti. */
export interface FloorParams {
  /** Poradie podlažia: 0 = 1. PP, 1 = 1. NP, 2 = 2. NP … */
  floor: number
  studios: number
  oneBed: number
  /** Ubytovacia plocha podlažia spolu (m²). */
  area: number
  /** Plocha balkónov na podlaží spolu (m²); rozdelí sa rovnomerne medzi apartmány. */
  balconyArea: number
  note: string
}

export interface BuildingParams {
  code: string
  name: string
  parcelNumber: string
  designRef: string
  grossFloorArea: number
  grossVolume: number
  note: string
}

export interface Rates {
  /** Hodnota rozostavanej stavby vloženej do projektu (€); pozemky sú v parcelách. */
  buildingValue: number
  /** Nehnuteľnosť je už vo vlastníctve projektu (true), alebo sa ešte len kupuje. */
  propertyPaid: boolean
  buildPerM2: number // stavebná rekonštrukcia a dokončenie €/m² hrubej plochy
  fitoutPerUnit: number // zariadenie jedného apartmánu
  commonFitout: number // vybavenie wellness, recepcie a reštaurácie
  siteWorks: number // vonkajšie úpravy, parkovisko, prípojky
  softPct: number // projekt, inžiniering a dozor ako % zo stavebných položiek
  contingencyPct: number // rezerva ako % zo všetkých položiek dokončenia
  basePricePerM2: number // cenníková cena €/m² pri predaji apartmánov investorom
  interestPct: number
  /** Typická plocha apartmánu so spálňou (m²); zvyšok ubytovacej plochy podlažia pripadne štúdiám. */
  oneBedArea: number
}

/** Jedna jednotka zadaná presne (číslo, podlažie, typ a plocha) – napríklad z prekreslených pôdorysov. */
export interface UnitSeed {
  no: string
  floor: number
  bedrooms: number
  area: number
  balcony?: number
  note?: string
}

/** Pravidlá cenníka, ak sa majú líšiť od východiskových. */
export interface PricingParams {
  floorAdjPct?: number[]
  roundTo?: number
  /** Koeficient, ktorým sa do predajnej plochy počíta balkón (0 = cena len z plochy interiéru). */
  balconyCoef?: number
}

export type TaskSeed = Omit<Task, 'id' | 'owner' | 'due' | 'status'> & { dueInDays: number }
export type RiskSeed = Omit<Risk, 'id' | 'owner' | 'status'>

export interface ProjectParams {
  project: ProjectInfo
  startMonth: string
  parcels: Omit<Parcel, 'id'>[]
  building: BuildingParams
  floors: FloorParams[]
  /** Presný zoznam jednotiek; ak je zadaný, nahrádza jednotky odvodené z podlaží. */
  units?: UnitSeed[]
  pricing?: PricingParams
  rates: Rates
  /** Predpoklady prevádzky; čo chýba, doplní sa východiskovými hodnotami. */
  hotel?: Partial<HotelAssumptions>
  tech: Omit<TechParam, 'id'>[]
  contacts: Omit<Contact, 'id'>[]
  documents: Omit<DocItem, 'id'>[]
  /** Úlohy a riziká konkrétneho projektu – pridajú sa pred všeobecné. */
  tasks?: TaskSeed[]
  risks?: RiskSeed[]
  /** Kroky povolení, ktoré sú už hotové alebo rozpracované (kľúč = názov kroku). */
  permitStatus?: Record<string, Pick<PermitItem, 'status'> & Partial<Pick<PermitItem, 'note' | 'doneDate'>>>
  /** Obrázky pribalené k súkromnému zostaveniu (priečinok private/media). */
  media?: MediaSeed[]
}

export type MediaSeed = Pick<MediaItem, 'title' | 'note' | 'kind' | 'w' | 'h' | 'line' | 'cover'> & { file: string }

// ───────────────────────── Harmonogram ─────────────────────────

interface PhaseSeed extends Omit<Phase, 'id' | 'progress'> {
  key: string
}

// Mesiac 0 = podpis financovania. Od podpisu po otvorenie 30 mesiacov.
const PHASES: PhaseSeed[] = [
  { key: 'study', name: 'Architektonická štúdia aparthotela a stanovisko obce', group: 'prep', start: 0, duration: 3, tag: null, note: 'Štúdia potvrdí počet jednotiek, denné svetlo, požiarnu bezpečnosť a parkovanie.' },
  { key: 'design', name: 'Projektová dokumentácia, položkový rozpočet a povolenie stavby', group: 'prep', start: 3, duration: 8, tag: null, note: '' },
  { key: 'tender', name: 'Výber zhotoviteľa a zmluva o dielo', group: 'prep', start: 8, duration: 3, tag: null, note: 'Zmluva s pevnou cenou pred prvým čerpaním.' },
  { key: 'sanacia', name: 'Sanácia skeletu a prípravné práce', group: 'build', start: 11, duration: 3, tag: 'construction_start', note: '' },
  { key: 'envelope', name: 'Strecha, fasáda a výplne otvorov', group: 'build', start: 13, duration: 7, tag: 'shell', note: 'Po uzavretí obálky možno robiť vnútorné práce bez ohľadu na počasie.' },
  { key: 'mep', name: 'Technické zariadenia budov', group: 'build', start: 14, duration: 10, tag: null, note: 'Všetky rozvody nové; prípojky sú vybudované, ale neboli v prevádzke.' },
  { key: 'interior', name: 'Priečky, povrchy a dokončovacie práce', group: 'build', start: 17, duration: 9, tag: null, note: '' },
  { key: 'lifts', name: 'Výťahy', group: 'build', start: 21, duration: 4, tag: null, note: '' },
  { key: 'site', name: 'Vonkajšie úpravy, parkovisko a prípojky', group: 'build', start: 22, duration: 5, tag: null, note: '' },
  { key: 'fitout', name: 'Zariadenie apartmánov a spoločných priestorov', group: 'finish', start: 25, duration: 3, tag: null, note: '' },
  { key: 'completion', name: 'Kolaudácia', group: 'finish', start: 27, duration: 2, tag: 'completion', note: '' },
  { key: 'opening', name: 'Otvorenie prevádzky', group: 'finish', start: 29, duration: 1, tag: 'handover', note: '' },
  { key: 'rampup', name: 'Nábeh prevádzky na stabilizovanú obsadenosť', group: 'sales', start: 30, duration: 24, tag: 'presale', note: 'Ukazovatele prevádzky platia pre stabilizovaný stav po nábehu.' },
]

const phaseId = (key: string): ID => `ph_${key}`

// ───────────────────────── Povolenia (Slovensko) ─────────────────────────

type PermitSeed = Omit<PermitItem, 'id' | 'due' | 'doneDate' | 'nameLocal'>

const PERMITS: PermitSeed[] = [
  { group: 'Pred začatím stavby', name: 'Stanovisko obce k súladu s územným plánom', authority: 'Obec', status: 'todo', note: 'Písomné potvrdenie, že ubytovacie zariadenie vyhovuje funkčnému využitiu plôch a na zmenu územného plánu netreba čakať.' },
  { group: 'Pred začatím stavby', name: 'Stanovisko stavebného úradu k pôvodnému povoleniu', authority: 'Stavebný úrad', status: 'todo', note: 'Či je pôvodné stavebné povolenie po prerušení stavby použiteľné a akým konaním sa dokončenie povolí.' },
  { group: 'Pred začatím stavby', name: 'Architektonická štúdia aparthotela', authority: 'Architekt', status: 'todo', note: 'Potvrdí počet jednotiek, prístup z chodby, denné svetlo, požiarnu bezpečnosť a parkovanie.' },
  { group: 'Pred začatím stavby', name: 'Statické posúdenie existujúcej konštrukcie', authority: 'Statik', status: 'todo', note: 'Vrátane plôch s vyšším úžitkovým zaťažením (reštaurácia, wellness).' },
  { group: 'Pred začatím stavby', name: 'Stavebno-technický a diagnostický prieskum', authority: 'Diagnostik', status: 'todo', note: 'Stav betónu a výstuže, vlhkosť a zatekanie, stav existujúcich rozvodov a prípojok.' },
  { group: 'Pred začatím stavby', name: 'Projektová dokumentácia a položkový rozpočet', authority: 'Projektant', status: 'todo', note: 'Podklad pre povolenie, tender a záväzný rozpočet.' },
  { group: 'Pred začatím stavby', name: 'Požiarnobezpečnostné riešenie', authority: 'Špecialista požiarnej ochrany', status: 'todo', note: 'Únikové cesty a požiarne úseky pre ubytovacie zariadenie; môže znížiť počet jednotiek.' },
  { group: 'Pred začatím stavby', name: 'Posúdenie parkovania', authority: 'Dopravný inžinier', status: 'todo', note: 'Počet parkovacích miest podľa platnej normy pre ubytovacie zariadenie s daným počtom jednotiek a lôžok.' },
  { group: 'Pred začatím stavby', name: 'Vyjadrenia správcov sietí a kapacita prípojok', authority: 'Správcovia sietí', status: 'todo', note: 'Voda, kanalizácia, plyn, elektrina – kapacita pre hotelovú prevádzku a podmienky sprevádzkovania.' },
  { group: 'Pred začatím stavby', name: 'Overenie prístupu a vecných bremien', authority: 'Advokát', status: 'todo', note: 'Či rozsah práva prechodu a prejazdu stačí na prevádzku hotela a vedenie sietí.' },
  { group: 'Pred začatím stavby', name: 'Povolenie dokončenia stavby', authority: 'Stavebný úrad', status: 'todo', note: 'Podľa stanoviska úradu: zmena stavby pred dokončením alebo nové konanie.' },
  { group: 'Pred začatím stavby', name: 'Zmluva o dielo so zhotoviteľom', authority: 'Zhotoviteľ', status: 'todo', note: 'Pevná cena, harmonogram, zádržné, záruky, zmluvné pokuty.' },
  { group: 'Pred začatím stavby', name: 'Stavebný dozor a koordinátor BOZP', authority: 'Investor', status: 'todo', note: 'Dozor potvrdzuje súpisy vykonaných prác pre čerpanie pôžičky.' },
  { group: 'Pred začatím stavby', name: 'Poistenie stavby s vinkuláciou', authority: 'Poisťovňa', status: 'todo', note: 'Vinkulácia poistného plnenia v prospech veriteľa.' },
  { group: 'Pred začatím stavby', name: 'Záložné právo v prospech veriteľa', authority: 'Okresný úrad, katastrálny odbor', status: 'todo', note: 'Záložné právo v prvom poradí na pozemky a stavbu podľa zmluvy o pôžičke.' },
  { group: 'Počas stavby', name: 'Stavebný denník', authority: 'Zhotoviteľ, dozor', status: 'todo', note: '' },
  { group: 'Počas stavby', name: 'Súpisy vykonaných prác a správy pre veriteľa', authority: 'Stavebný dozor', status: 'todo', note: 'Čerpanie po etapách; pravidelná správa o postupe stavby a čerpaní rozpočtu.' },
  { group: 'Počas stavby', name: 'Skúšky a doklady o materiáloch', authority: 'Zhotoviteľ, dozor', status: 'todo', note: '' },
  { group: 'Počas stavby', name: 'Zmeny oproti projektu', authority: 'Stavebný úrad', status: 'na', note: 'Len ak sa stavba odchýli od povolenej dokumentácie.' },
  { group: 'Po dokončení', name: 'Revízie a úradné skúšky zariadení', authority: 'Revízni technici', status: 'todo', note: 'Výťahy, elektroinštalácia, plyn, tlakové zariadenia, požiarne zariadenia.' },
  { group: 'Po dokončení', name: 'Geodetické zameranie a zápis stavby do katastra', authority: 'Geodet, kataster', status: 'todo', note: '' },
  { group: 'Po dokončení', name: 'Energetický certifikát', authority: 'Energetický certifikátor', status: 'todo', note: '' },
  { group: 'Po dokončení', name: 'Kolaudácia', authority: 'Stavebný úrad', status: 'todo', note: '' },
  { group: 'Po dokončení', name: 'Znalecký posudok po dokončení', authority: 'Znalec', status: 'todo', note: 'Hodnota na účel zabezpečenia a refinancovania.' },
  { group: 'Prevádzka', name: 'Zmluva s prevádzkovateľom', authority: 'Prevádzkovateľ', status: 'todo', note: 'Poplatok, zodpovednosť za obsadenosť, rezerva na obnovu zariadenia.' },
  { group: 'Prevádzka', name: 'Uvedenie priestorov do prevádzky a prevádzkový poriadok', authority: 'Regionálny úrad verejného zdravotníctva', status: 'todo', note: 'Ubytovanie, stravovanie a wellness; rozsah overiť s úradom.' },
  { group: 'Prevádzka', name: 'Ohlásenie prevádzkarne a živnostenské oprávnenia', authority: 'Okresný úrad, živnostenský odbor', status: 'todo', note: '' },
  { group: 'Prevádzka', name: 'Miestna daň za ubytovanie a evidencia hostí', authority: 'Obec', status: 'todo', note: 'Registrácia platiteľa dane; hlásenie pobytu cudzincov podľa platných predpisov.' },
  { group: 'Prevádzka', name: 'Daňový režim – DPH pri výstavbe a prenájme', authority: 'Daňový poradca', status: 'todo', note: 'Odpočet DPH z výstavby, znížená sadzba pri ubytovaní, režim pri predaji apartmánov.' },
]

// ───────────────────────── Riziká ─────────────────────────

const RISKS: RiskSeed[] = [
  { category: 'Hodnota', title: 'Hodnota po dokončení nižšia než náklady', probability: 4, impact: 5, mitigation: 'Výšku pôžičky odvodiť od hodnoty po dokončení a od krytia úrokov, nie od rozpočtu; rozdiel kryjú vlastné zdroje.' },
  { category: 'Náklady', title: 'Prekročenie rozpočtu dokončenia', probability: 4, impact: 4, mitigation: 'Položkový rozpočet pred čerpaním, zmluva o dielo s pevnou cenou, čerpanie po etapách pod dohľadom dozoru.' },
  { category: 'Technické', title: 'Skrytý stav konštrukcií a rozvodov po dlhom prerušení stavby', probability: 3, impact: 4, mitigation: 'Diagnostický prieskum pred tendrom; rozpočet počíta s novými rozvodmi, kompletnou sanáciou a rezervou.' },
  { category: 'Trh', title: 'Nižšia obsadenosť alebo cena za noc', probability: 3, impact: 4, mitigation: 'Stresový a opatrný scenár v modeli, skúsený prevádzkovateľ, predaj cez portály a cestovné kancelárie na viacerých trhoch.' },
  { category: 'Financovanie', title: 'Úroky počas výstavby a nábehu prevádzky', probability: 4, impact: 3, mitigation: 'Rezerva na úroky v štruktúre financovania a dohodnutý spôsob ich platenia počas výstavby.' },
  { category: 'Financovanie', title: 'Splatenie istiny v dohodnutom termíne', probability: 3, impact: 5, mitigation: 'Vopred dohodnutý variant splatenia (refinancovanie, predaj celku, predaj apartmánov) a záložné právo na celom objekte.' },
  { category: 'Povolenia', title: 'Povolenia a územný plán', probability: 3, impact: 4, mitigation: 'Písomné stanovisko obce a stavebného úradu pred prvým čerpaním.' },
  { category: 'Projekt', title: 'Nižší počet jednotiek, než ukazuje bilancia plôch', probability: 3, impact: 3, mitigation: 'Architektonická štúdia preverí denné svetlo, požiarnu bezpečnosť a parkovanie; ekonomika sa prepočíta na potvrdený počet.' },
  { category: 'Termín', title: 'Oneskorenie výstavby', probability: 3, impact: 3, mitigation: 'Zmluvné míľniky a pokuty, rezerva v harmonograme, pravidelné kontrolné dni.' },
  { category: 'Právne', title: 'Prístup a vecné bremená', probability: 2, impact: 4, mitigation: 'Overiť rozsah práva prechodu a prejazdu pre prevádzku hotela a vedenie sietí.' },
  { category: 'Siete', title: 'Kapacita a stav prípojok, ktoré neboli v prevádzke', probability: 3, impact: 3, mitigation: 'Vyjadrenia správcov sietí a tlakové skúšky pred projektom.' },
  { category: 'Dane', title: 'Nesprávne nastavený režim DPH', probability: 2, impact: 3, mitigation: 'Daňový poradca pred začatím výstavby; odpočet pri výstavbe, sadzba pri ubytovaní.' },
]

// ───────────────────────── Úlohy ─────────────────────────

const TASKS: TaskSeed[] = [
  { title: 'Doplniť parametre pôžičky: suma, úrok, splatnosť, platenie úrokov počas výstavby', area: 'Financovanie', priority: 1, dueInDays: 7, note: 'Zadáva sa v module Prevádzka a financovanie.' },
  { title: 'Doplniť výšku vlastných zdrojov a vybrať variant splatenia istiny', area: 'Financovanie', priority: 1, dueInDays: 7, note: '' },
  { title: 'Vyžiadať stanovisko obce a stavebného úradu', area: 'Povolenia', priority: 1, dueInDays: 14, note: 'Súlad s územným plánom a spôsob povolenia dokončenia stavby.' },
  { title: 'Zadať architektonickú štúdiu aparthotela', area: 'Projekt', priority: 1, dueInDays: 14, note: 'Potvrdiť počet jednotiek; delenie je zatiaľ prepočet plôch, nie návrh dispozícií.' },
  { title: 'Nahradiť odhad rozpočtu ponukami zhotoviteľov', area: 'Rozpočet', priority: 1, dueInDays: 45, note: 'Jednotkové ceny sú pracovný predpoklad.' },
  { title: 'Overiť ceny za noc, obsadenosť a maržu s prevádzkovateľom', area: 'Prevádzka', priority: 1, dueInDays: 30, note: 'Vrátane provízií portálov, poplatku prevádzkovateľovi a rezervy na obnovu.' },
  { title: 'Overiť výnosové miery na ocenenie so znalcom alebo bankou', area: 'Financovanie', priority: 2, dueInDays: 30, note: '' },
  { title: 'Doplniť náklady mimo rozpočtu dokončenia', area: 'Rozpočet', priority: 2, dueInDays: 21, note: 'Predotváracie náklady, prevádzkový kapitál, prípadná kúpna cena.' },
  { title: 'Preveriť počet parkovacích miest', area: 'Projekt', priority: 2, dueInDays: 30, note: '' },
  { title: 'Prejsť s daňovým poradcom DPH pri výstavbe a pri prenájme', area: 'Dane', priority: 2, dueInDays: 30, note: '' },
  { title: 'Zvážiť nový znalecký posudok na účel zabezpečenia', area: 'Financovanie', priority: 3, dueInDays: 45, note: '' },
]

// ───────────────────────── Pomocné funkcie ─────────────────────────

function addDays(iso: string, days: number): string {
  const t = Date.parse(`${iso}T00:00:00Z`) + days * 86_400_000
  return new Date(t).toISOString().slice(0, 10)
}

const round1 = (v: number) => Math.round(v * 10) / 10

export function hotelFrom(p: Partial<HotelAssumptions> | undefined): HotelAssumptions {
  const h = { ...DEFAULT_HOTEL, ...(p ?? {}) }
  return { ...h, scenarios: h.scenarios.map((s) => ({ ...s })) }
}

export function defaultSettings(startMonth: string, rates: Rates, hotel: HotelAssumptions, units: number, propertyPerM2: number, landArea: number): Settings {
  const base = hotel.scenarios.find((s) => s.id === hotel.baseScenarioId) ?? hotel.scenarios[0]
  const row = scenarioRow(base, units, hotel)
  const opening = PHASES.find((x) => x.key === 'opening')!
  return {
    startMonth,
    vatPct: 23,
    pricesIncludeVat: true,
    profitTaxPct: 21,
    areaCoef: { coveredTerrace: 0.5, loggia: 0.5, roofTerrace: 0.25, garden: 0.1 },
    pricing: { basePerM2: rates.basePricePerM2, floorAdjPct: [0, 0, 2, 3, 4, 5], buildingAdjPct: {}, parkingPrice: 0, roundTo: 500 },
    // Predaj apartmánov investorom je len jeden z variantov splatenia – začína po otvorení.
    sales: { startMonth: opening.start + 1, endMonth: opening.start + 25, depositPct: 10, shellPct: 0, finalPct: 90 },
    // Nehnuteľnosť, ktorú projekt už vlastní, je vložený vlastný zdroj.
    finance: { equity: rates.propertyPaid ? Math.round(propertyPerM2 * landArea) : 0, loanLimit: 0, interestPct: rates.interestPct, feePct: 1 },
    // Zhoduje sa so základným scenárom prevádzky: tržby zadané priamo, náklady ako podiel tržieb.
    rent: {
      adr1: base.adr,
      adr2: base.adr,
      adr2roof: base.adr,
      nights: Math.round(365 * (base.occupancyPct / 100)),
      feesPct: 100 - base.marginPct,
      costPerUnitYear: 0,
      capRatePct: hotel.capRates[Math.floor(hotel.capRates.length / 2)] ?? 8,
      seasonIncome: Math.round(row.revenue),
    },
    hotel,
    landExitPerM2: Math.round(propertyPerM2 * 100) / 100,
    scenarios: [
      { id: 'sc_pes', name: 'Pesimistický', priceDeltaPct: -8, constructionDeltaPct: 20, delayMonths: 6, salesShiftMonths: 9, interestDeltaPp: 1 },
      { id: 'sc_real', name: 'Realistický', priceDeltaPct: 0, constructionDeltaPct: 0, delayMonths: 0, salesShiftMonths: 0, interestDeltaPp: 0 },
      { id: 'sc_opt', name: 'Optimistický', priceDeltaPct: 6, constructionDeltaPct: -20, delayMonths: 0, salesShiftMonths: -4, interestDeltaPp: -0.5 },
    ],
  }
}

function costTemplate(p: ProjectParams, landTotal: number, units: number): CostItem[] {
  const r = p.rates
  let i = 0
  const item = (c: Omit<CostItem, 'id' | 'contracted' | 'paid'> & { paid?: number }): CostItem => {
    i += 1
    return { id: `cost_${String(i).padStart(2, '0')}`, contracted: c.paid ?? 0, paid: c.paid ?? 0, group: c.group, name: c.name, calc: c.calc, timing: c.timing, note: c.note }
  }
  const construction = p.building.grossFloorArea * r.buildPerM2 + r.commonFitout + r.siteWorks
  const fitout = units * r.fitoutPerUnit
  const soft = (construction * r.softPct) / 100
  const reserve = Math.round(((construction + fitout + soft) * r.contingencyPct) / 100)
  return [
    item({ group: 'land', name: 'Pozemky – hodnota podľa posudku', calc: { kind: 'land' }, timing: { mode: 'month', month: 0 }, paid: r.propertyPaid ? landTotal : 0, note: 'Súčet parciel × hodnota za m² (karta projektu).' }),
    item({ group: 'land', name: 'Rozostavaná stavba – hodnota podľa posudku', calc: { kind: 'fixed', amount: r.buildingValue }, timing: { mode: 'month', month: 0 }, paid: r.propertyPaid ? r.buildingValue : 0, note: 'Hodnota nehnuteľnosti vloženej do projektu. Ak sa nehnuteľnosť kupuje, nahraďte kúpnou cenou.' }),

    item({ group: 'build', name: 'Stavebná rekonštrukcia a dokončenie', calc: { kind: 'boq', scope: 'building' }, timing: { mode: 'construction' }, note: 'Podľa modulu Rozpočet stavby: hrubá plocha × cena na m², rozdelená na oddiely.' }),
    item({ group: 'build', name: 'Vybavenie spoločných priestorov, vonkajšie úpravy a prípojky', calc: { kind: 'boq', scope: 'site' }, timing: { mode: 'construction' }, note: 'Wellness, recepcia, reštaurácia, parkovisko, prípojky.' }),
    item({ group: 'build', name: 'Zariadenie apartmánov', calc: { kind: 'qty', qty: units, unit: 'apartmán', unitPrice: r.fitoutPerUnit }, timing: { mode: 'phase', phaseId: phaseId('fitout') }, note: 'Nábytok, kuchynský kút, spotrebiče, textil.' }),

    item({ group: 'soft', name: 'Projekt, inžiniering a stavebný dozor', calc: { kind: 'pct', base: 'construction', pct: r.softPct }, timing: { mode: 'project' }, note: 'Percento zo stavebných položiek.' }),
    item({ group: 'soft', name: 'Poistenie stavby', calc: { kind: 'fixed', amount: 0 }, timing: { mode: 'phase', phaseId: phaseId('sanacia') }, note: 'Doplniť podľa ponuky poisťovne.' }),

    item({ group: 'sales', name: 'Predotváracie náklady a marketing', calc: { kind: 'fixed', amount: 0 }, timing: { mode: 'phase', phaseId: phaseId('fitout') }, note: 'Mimo rozpočtu dokončenia – doplniť: nábor a zaškolenie, rezervačný systém, kampaň pred otvorením.' }),
    item({ group: 'overhead', name: 'Prevádzkový kapitál na prvé mesiace', calc: { kind: 'fixed', amount: 0 }, timing: { mode: 'phase', phaseId: phaseId('opening') }, note: 'Mimo rozpočtu dokončenia – doplniť.' }),
    item({ group: 'overhead', name: 'Réžia projektovej spoločnosti', calc: { kind: 'monthly', amount: 0 }, timing: { mode: 'project' }, note: 'Účtovníctvo, správa, právne služby – mesačná suma počas projektu.' }),

    item({ group: 'reserve', name: 'Rezerva', calc: { kind: 'fixed', amount: reserve }, timing: { mode: 'construction' }, note: `${r.contingencyPct} % zo stavebných položiek, zariadenia a projektu. Pri zmene rozpočtu sumu upravte.` }),
  ]
}

function tenderTemplate(sectionIds: ID[]): Tender[] {
  const pick = (codes: string[]) => sectionIds.filter((id) => codes.some((c) => id === `sec_${c}`))
  const mk = (id: string, name: string, codes: string[], note = ''): Tender => ({
    id, name, sectionIds: pick(codes), status: 'prep', deadline: null, bids: [], winnerBidId: null, note,
  })
  return [
    mk('tn_general', 'Generálny zhotoviteľ – stavba', ['01', '02', '03', '04', '05', '06'], 'Sanácia, obálka budovy a dokončovacie práce.'),
    mk('tn_mep', 'Technické zariadenia budov', ['07', '08', '09', '11']),
    mk('tn_lifts', 'Výťahy', ['10']),
    mk('tn_fitout', 'Vybavenie wellness, recepcie a reštaurácie', ['20']),
    mk('tn_site', 'Vonkajšie úpravy a prípojky', ['21', '22', '23']),
  ]
}

/** Apartmány jedného podlažia: štúdiá a apartmány so spálňou s plochami z bilancie podlažia. */
function floorUnits(f: FloorParams, buildingId: ID, oneBedArea: number): Unit[] {
  const count = f.studios + f.oneBed
  if (count <= 0) return []
  const oneBed = f.oneBed > 0 ? oneBedArea : 0
  const studio = f.studios > 0 ? round1((f.area - f.oneBed * oneBed) / f.studios) : 0
  const balcony = f.balconyArea > 0 ? round1(f.balconyArea / count) : 0
  const out: Unit[] = []
  for (let i = 0; i < count; i++) {
    const bedroom = i >= f.studios
    const label = `${f.floor}${String(i + 1).padStart(2, '0')}`
    out.push({
      id: `u_${label}`,
      buildingId,
      label,
      floor: f.floor,
      layout: bedroom ? 'Apartmán so spálňou' : 'Štúdio',
      bedrooms: bedroom ? 1 : 0,
      interior: bedroom ? oneBed : studio,
      coveredTerrace: 0,
      loggia: balcony,
      roofTerrace: 0,
      garden: 0,
      parking: 0,
      orientation: '',
      status: 'free',
      priceMode: 'auto',
      manualPrice: 0,
      soldPrice: null,
      saleDate: null,
      clientId: null,
      note: f.note,
    })
  }
  return out
}

function seedUnit(u: UnitSeed, buildingId: ID): Unit {
  return {
    id: `u_${u.no}`,
    buildingId,
    label: u.no,
    floor: u.floor,
    layout: u.bedrooms > 0 ? 'Apartmán so spálňou' : 'Štúdio',
    bedrooms: u.bedrooms,
    interior: u.area,
    coveredTerrace: 0,
    loggia: u.balcony ?? 0,
    roofTerrace: 0,
    garden: 0,
    parking: 0,
    orientation: '',
    status: 'free',
    priceMode: 'auto',
    manualPrice: 0,
    soldPrice: null,
    saleDate: null,
    clientId: null,
    note: u.note ?? '',
  }
}

/** Zostaví kompletný projekt z parametrov. */
export function createProject(p: ProjectParams, today: string): ProjectData {
  const now = new Date().toISOString()
  const parcels: Parcel[] = p.parcels.map((x, i) => ({ ...x, id: `par_${i + 1}` }))
  const landTotal = parcels.reduce((a, x) => a + x.area * x.pricePerM2, 0)
  const landArea = parcels.reduce((a, x) => a + x.area, 0)

  const building = { ...p.building, id: `b_${p.building.code}`, startOffset: 0 }
  const units = p.units?.length ? p.units.map((u) => seedUnit(u, building.id)) : p.floors.flatMap((f) => floorUnits(f, building.id, p.rates.oneBedArea))

  const phases: Phase[] = PHASES.map(({ key, ...rest }) => ({ ...rest, id: phaseId(key), progress: 0 }))
  const keys: PhaseKey[] = ['sanacia', 'envelope', 'mep', 'interior', 'lifts', 'site', 'fitout']
  const phaseIds = Object.fromEntries(keys.map((k) => [k, phaseId(k)])) as Record<PhaseKey, ID>
  const { sections, items } = generateBoq(
    { gfa: p.building.grossFloorArea, buildPerM2: p.rates.buildPerM2, commonFitout: p.rates.commonFitout, siteWorks: p.rates.siteWorks },
    phaseIds,
  )

  const hotel = hotelFrom(p.hotel)
  const propertyPerM2 = landArea > 0 ? (landTotal + p.rates.buildingValue) / landArea : 0
  const settings = defaultSettings(p.startMonth, p.rates, hotel, units.length, propertyPerM2, landArea)
  if (p.pricing?.floorAdjPct) settings.pricing.floorAdjPct = [...p.pricing.floorAdjPct]
  if (p.pricing?.roundTo) settings.pricing.roundTo = p.pricing.roundTo
  if (p.pricing?.balconyCoef !== undefined) settings.areaCoef.loggia = p.pricing.balconyCoef

  const permits: PermitItem[] = PERMITS.map((x, i) => {
    const o = p.permitStatus?.[x.name]
    return { ...x, id: `per_${i + 1}`, nameLocal: '', due: null, doneDate: o?.doneDate ?? null, status: o?.status ?? x.status, note: o?.note ?? x.note }
  })
  const risks = [...(p.risks ?? []), ...RISKS]
  const tasks = [...(p.tasks ?? []), ...TASKS]

  return {
    schema: 1,
    meta: { createdAt: now, updatedAt: now },
    project: p.project,
    settings,
    parcels,
    buildings: [building],
    tech: p.tech.map((t, i) => ({ ...t, id: `tech_${i + 1}` })),
    units,
    clients: [],
    activities: [],
    payments: [],
    costs: costTemplate(p, landTotal, units.length),
    boqSections: sections,
    boq: items,
    phases,
    contacts: p.contacts.map((c, i) => ({ ...c, id: `con_${i + 1}` })),
    tenders: tenderTemplate(sections.map((s) => s.id)),
    permits,
    documents: p.documents.map((d, i) => ({ ...d, id: `doc_${i + 1}` })),
    risks: risks.map((x, i) => ({ ...x, id: `risk_${i + 1}`, owner: '', status: 'open' as const })),
    tasks: tasks.map(({ dueInDays, ...x }, i) => ({ ...x, id: `task_${i + 1}`, owner: '', due: addDays(today, dueInDays), status: 'todo' as const })),
    media: (p.media ?? []).map((m, i) => ({ ...m, id: `med_${i + 1}`, assetId: null, src: null, addedAt: now })),
  }
}
