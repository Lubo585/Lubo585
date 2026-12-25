import { addDays, todayStr } from './dates'
import { newId } from './text'
import type { Priority, ProjectStatus, Snapshot, TaskStatus } from './types'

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

export function createSampleData(): Snapshot {
  const today = todayStr()
  const data: Snapshot = { companies: [], projects: [], tasks: [], subtasks: [], attachments: [] }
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
  return data
}
