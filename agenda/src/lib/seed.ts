import { addDays, todayStr } from './dates'
import { newId } from './text'
import { defaultGoalYear } from './goals'
import { addMonths, annuity } from './loans'
import { EMPTY_SNAPSHOT, type GoalCategory, type Priority, type ProjectStatus, type Snapshot, type TaskStatus } from './types'

// Vymyslené ukážkové údaje. Termíny sa počítajú od dnešného dňa, aby bolo vždy
// vidieť úlohy po termíne, na dnes aj na najbližšie dni.

interface SeedTask {
  title: string
  due?: number
  priority?: Priority
  status?: TaskStatus
  notes?: string
  /** Podúlohy; hviezdička na začiatku znamená hotovú. */
  subtasks?: string[]
}

interface SeedProject {
  name: string
  description?: string
  status?: ProjectStatus
  due?: number
  tasks: SeedTask[]
}

interface SeedCompany {
  name: string
  color: string
  note?: string
  projects: SeedProject[]
}

const SEED: SeedCompany[] = [
  {
    name: 'Alfa Stavby, s.r.o.',
    color: '#1f5f5b',
    note: 'Stavebná firma – subdodávky a vlastné projekty.',
    projects: [
      {
        name: 'Bytový dom Terasa',
        description: 'Subdodávka hrubej stavby, odovzdanie po etapách.',
        due: 45,
        tasks: [
          {
            title: 'Podpísať zmluvu o dielo so subdodávateľom',
            due: -2,
            priority: 'high',
            status: 'in_progress',
            notes: 'Čaká sa na pripomienky druhej strany k zmluvnej pokute.',
            subtasks: ['*Pripraviť návrh zmluvy', '*Poslať návrh na pripomienky', 'Zapracovať pripomienky', 'Podpis oboch strán'],
          },
          {
            title: 'Objednať lešenie na 2. etapu',
            due: 0,
            priority: 'high',
            subtasks: ['*Vyžiadať tri cenové ponuky', 'Vybrať dodávateľa', 'Potvrdiť termín montáže'],
          },
          {
            title: 'Kontrolný deň na stavbe',
            due: 3,
            priority: 'medium',
            subtasks: ['Pripraviť zápis z minulého kontrolného dňa', 'Fotodokumentácia', 'Zoznam nedorobkov'],
          },
          { title: 'Vystaviť faktúru za 1. etapu', due: -6, status: 'done', priority: 'medium' },
          { title: 'Aktualizovať harmonogram prác', due: 9, priority: 'low' },
        ],
      },
      {
        name: 'Ročná uzávierka',
        description: 'Podklady pre účtovníčku a audit.',
        due: 20,
        tasks: [
          {
            title: 'Odovzdať podklady účtovníčke',
            due: 5,
            priority: 'high',
            status: 'in_progress',
            subtasks: ['*Bankové výpisy', '*Došlé faktúry', 'Pokladničné doklady', 'Inventúra skladu', 'Cestovné príkazy'],
          },
          { title: 'Inventarizácia majetku', due: 12, priority: 'medium', subtasks: ['Súpis majetku', 'Protokol o vyradení'] },
          { title: 'Dohodnúť termín s audítorom', priority: 'low' },
        ],
      },
    ],
  },
  {
    name: 'Beta Logistik GmbH',
    color: '#2b5fa8',
    note: 'Nemecký partner – preprava a sklad.',
    projects: [
      {
        name: 'Rámcová zmluva o preprave',
        description: 'Nová rámcová zmluva na ďalší rok vrátane cenníka.',
        due: 12,
        tasks: [
          {
            title: 'Pripomienkovať návrh zmluvy',
            due: 1,
            priority: 'high',
            status: 'in_progress',
            subtasks: ['*Prečítať návrh', '*Skontrolovať zodpovednosť za škodu', 'Navrhnúť úpravu platobných podmienok', 'Odoslať pripomienky'],
          },
          { title: 'Zabezpečiť úradný preklad príloh', due: 6, priority: 'medium' },
          {
            title: 'Aktualizovať cenník na budúci rok',
            due: 10,
            priority: 'medium',
            subtasks: ['Zozbierať náklady na palivo', 'Navrhnúť nové sadzby'],
          },
        ],
      },
      {
        name: 'Nábor vodičov',
        description: 'Pozastavené do schválenia rozpočtu.',
        status: 'paused',
        tasks: [
          { title: 'Zverejniť inzerát', status: 'done', due: -20 },
          { title: 'Pohovory s kandidátmi', priority: 'medium', subtasks: ['*Prvé kolo', 'Druhé kolo', 'Ponuky'] },
        ],
      },
    ],
  },
  {
    name: 'Vinárstvo Gama',
    color: '#b0457c',
    note: 'Rodinné vinárstvo – predaj a podujatia.',
    projects: [
      {
        name: 'Nový e-shop',
        description: 'Spustenie online predaja pred jarnou sezónou.',
        due: 60,
        tasks: [
          {
            title: 'Vybrať platformu a dodávateľa',
            due: -1,
            priority: 'medium',
            subtasks: ['*Zoznam požiadaviek', '*Porovnať tri ponuky', 'Rozhodnúť a objednať'],
          },
          {
            title: 'Nafotiť produkty',
            due: 14,
            priority: 'low',
            subtasks: ['Dohodnúť fotografa', 'Pripraviť fľaše a etikety', 'Vybrať fotky'],
          },
          { title: 'Obchodné podmienky a ochrana údajov', due: 21, priority: 'high', notes: 'Skontrolovať lehotu na odstúpenie od zmluvy.' },
        ],
      },
      {
        name: 'Degustačný večer',
        description: 'Jesenné podujatie pre stálych zákazníkov.',
        status: 'done',
        due: -30,
        tasks: [
          { title: 'Rezervovať priestor', status: 'done', due: -50 },
          { title: 'Rozoslať pozvánky', status: 'done', due: -40, subtasks: ['*Zoznam hostí', '*Grafika pozvánky', '*Odoslanie'] },
          { title: 'Vyhodnotiť podujatie', status: 'done', due: -28 },
        ],
      },
    ],
  },
]

interface SeedGoal {
  title: string
  category: GoalCategory
  why: string
  /** Cieľový deň v roku vo formáte MM-DD. */
  target: string
  /** Kroky ako „MM-DD|text“; hviezdička na začiatku znamená hotový. */
  steps: string[]
}

export const SEED_GOALS: SeedGoal[] = [
  {
    title: 'Mercedes-AMG G 63',
    category: 'car',
    why: 'Auto, ktoré si chcem dopriať za odvedenú prácu.',
    target: '12-15',
    steps: [
      '02-28|Vybrať konfiguráciu, farbu a výbavu',
      '03-31|Stanoviť rozpočet a spôsob financovania',
      '04-30|Skúšobná jazda u predajcu',
      '06-30|Pripraviť akontáciu',
      '09-30|Záväzná objednávka',
      '12-15|Prevzatie auta',
    ],
  },
  {
    title: 'Dokončenie domu v Starej Ľubovni',
    category: 'home',
    why: 'Miesto, kde budeme doma.',
    target: '12-15',
    steps: [
      '01-31|Finálny rozpočet a harmonogram dokončenia',
      '03-31|Rozvody – elektrina, voda, kúrenie',
      '05-31|Omietky a podlahy',
      '07-31|Kúpeľne a obklady',
      '09-30|Kuchyňa a interiérové dvere',
      '10-31|Fasáda a okolie domu',
      '12-15|Kolaudácia a sťahovanie',
    ],
  },
]

const DEMO_GOALS: SeedGoal[] = [
  ...SEED_GOALS,
  {
    title: 'Rodinná dovolenka pri mori',
    category: 'travel',
    why: 'Dva týždne úplne bez práce.',
    target: '08-15',
    steps: ['*01-31|Vybrať termín a destináciu', '03-15|Rezervovať ubytovanie a letenky', '07-31|Naplánovať výlety'],
  },
]

export function createSampleData(): Snapshot {
  const today = todayStr()
  const data: Snapshot = {
    ...EMPTY_SNAPSHOT,
    companies: [],
    projects: [],
    tasks: [],
    subtasks: [],
    goals: [],
    goal_steps: [],
    thanks: [],
    debts: [],
    debt_costs: [],
    loans: [],
    loan_payments: [],
    assets: [],
  }
  // Každý záznam dostane o chvíľu neskorší čas vytvorenia, aby sa zachovalo poradie.
  let tick = Date.now() - 60_000
  const stamp = () => new Date(tick++).toISOString()

  for (const c of SEED) {
    const companyId = newId()
    const at = stamp()
    data.companies.push({ id: companyId, name: c.name, color: c.color, note: c.note ?? '', created_at: at, updated_at: at })

    for (const p of c.projects) {
      const projectId = newId()
      const pAt = stamp()
      data.projects.push({
        id: projectId,
        company_id: companyId,
        name: p.name,
        description: p.description ?? '',
        status: p.status ?? 'active',
        due_date: p.due === undefined ? null : addDays(today, p.due),
        created_at: pAt,
        updated_at: pAt,
      })

      for (const t of p.tasks) {
        const taskId = newId()
        const tAt = stamp()
        // Úloha s aspoň jednou hotovou podúlohou je rozpracovaná, aj keď to ukážka výslovne neuvádza.
        const status = t.status ?? (t.subtasks?.some((s) => s.startsWith('*')) ? 'in_progress' : 'todo')
        data.tasks.push({
          id: taskId,
          project_id: projectId,
          title: t.title,
          notes: t.notes ?? '',
          status,
          priority: t.priority ?? 'medium',
          due_date: t.due === undefined ? null : addDays(today, t.due),
          completed_at: status === 'done' ? tAt : null,
          created_at: tAt,
          updated_at: tAt,
        })

        ;(t.subtasks ?? []).forEach((raw, position) => {
          const sAt = stamp()
          const isDone = raw.startsWith('*')
          data.subtasks.push({
            id: newId(),
            task_id: taskId,
            title: isDone ? raw.slice(1) : raw,
            is_done: isDone,
            position,
            created_at: sAt,
            updated_at: sAt,
          })
        })
      }
    }
  }

  const year = defaultGoalYear([], today)
  DEMO_GOALS.forEach((g, position) => {
    const goalId = newId()
    const gAt = stamp()
    data.goals.push({
      id: goalId,
      title: g.title,
      why: g.why,
      category: g.category,
      year,
      target_date: `${year}-${g.target}`,
      status: 'active',
      cover_image_id: null,
      position,
      created_at: gAt,
      updated_at: gAt,
    })
    g.steps.forEach((raw, stepPosition) => {
      const sAt = stamp()
      const isDone = raw.startsWith('*')
      const [due, title] = (isDone ? raw.slice(1) : raw).split('|')
      data.goal_steps.push({
        id: newId(),
        goal_id: goalId,
        title,
        is_done: isDone,
        due_date: `${year}-${due}`,
        position: stepPosition,
        created_at: sAt,
        updated_at: sAt,
      })
    })
  })

  // Vymyslení ľudia a firmy – len aby bolo vidieť, ako sekcie vyzerajú.
  const thanks: [string, string, number, number | null][] = [
    ['Peter Horák', 'Pomohol mi so sťahovaním kancelárie, hoci mal vlastnej práce dosť.', -6, null],
    ['Zuzana Malá', 'Odporučila ma klientovi, z ktorého je dnes dlhodobá spolupráca.', -20, null],
    ['Martin Kováč', 'Požičal mi auto, keď bolo moje v servise.', -41, -38],
  ]
  for (const [person, reason, happened, sent] of thanks) {
    const at = stamp()
    data.thanks.push({
      id: newId(),
      person,
      reason,
      happened_on: addDays(today, happened),
      message: '',
      sent_on: sent === null ? null : addDays(today, sent),
      created_at: at,
      updated_at: at,
    })
  }

  const debts: { debtor: string; kind: 'person' | 'company'; reason: string; amount: number; due: number; rate: number; paid?: number; costs?: [string, number, number][] }[] = [
    {
      debtor: 'Stavmont Delta, s.r.o.',
      kind: 'company',
      reason: 'Neuhradená faktúra za právne služby',
      amount: 4800,
      due: -152,
      rate: 12.15,
      costs: [
        ['Paušálna náhrada nákladov', 40, -150],
        ['Súdny poplatok za návrh', 288, -60],
      ],
    },
    { debtor: 'Roman Bielik', kind: 'person', reason: 'Pôžička na auto', amount: 2500, due: -47, rate: 9.15 },
    { debtor: 'Kvetinárstvo Lúka', kind: 'company', reason: 'Záloha za zrušené podujatie', amount: 650, due: 12, rate: 0 },
    { debtor: 'Ivan Hruška', kind: 'person', reason: 'Vrátenie kaucie', amount: 900, due: -90, rate: 5, paid: -30 },
  ]
  for (const d of debts) {
    const id = newId()
    const at = stamp()
    data.debts.push({
      id,
      debtor: d.debtor,
      kind: d.kind,
      reason: d.reason,
      amount: d.amount,
      due_date: addDays(today, d.due),
      interest_rate: d.rate,
      note: '',
      paid_on: d.paid === undefined ? null : addDays(today, d.paid),
      created_at: at,
      updated_at: at,
    })
    for (const [title, amount, when] of d.costs ?? []) {
      data.debt_costs.push({ id: newId(), debt_id: id, title, amount, incurred_on: addDays(today, when), created_at: stamp() })
    }
  }

  const loans: { name: string; who: string; direction: 'owe' | 'owed'; principal: number; rate: number; count: number; paid: number; first: number }[] = [
    { name: 'Úver na auto', who: 'Ukážková banka', direction: 'owe', principal: 18_000, rate: 5.9, count: 36, paid: 7, first: -200 },
    { name: 'Pôžička bratovi', who: 'Tomáš', direction: 'owed', principal: 3000, rate: 0, count: 10, paid: 3, first: -100 },
  ]
  for (const l of loans) {
    const id = newId()
    const at = stamp()
    data.loans.push({
      id,
      name: l.name,
      counterparty: l.who,
      direction: l.direction,
      category: '',
      principal: l.principal,
      interest_rate: l.rate,
      note: '',
      created_at: at,
      updated_at: at,
    })
    const amount = annuity(l.principal, l.rate, l.count)
    const first = addDays(today, l.first)
    for (let i = 0; i < l.count; i++) {
      const due = addMonths(first, i)
      data.loan_payments.push({ id: newId(), loan_id: id, due_date: due, amount, paid_on: i < l.paid ? due : null, created_at: stamp() })
    }
  }
  const assets: [string, string, string, number, number, string][] = [
    ['Byt v meste', 'Majetok súkromný', '', 1, 185_000, ''],
    ['Sklad s kanceláriami', 'Majetok firemný – budovy', 'Ukážková firma, s.r.o.', 1, 420_000, 'Znalecký posudok'],
    ['Dodávka', 'Majetok firemný – autá', 'Ukážková firma, s.r.o.', 2, 38_000, ''],
    ['Vysokozdvižný vozík', 'Majetok firemný – autá', 'Ukážková firma, s.r.o.', 1, 0, ''],
  ]
  for (const [name, category, owner, quantity, value, note] of assets) {
    const at = stamp()
    data.assets.push({ id: newId(), name, category, owner, quantity, value, note, created_at: at, updated_at: at })
  }
  return data
}
