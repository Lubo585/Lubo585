import { describe, expect, it } from 'vitest'
import { addDays, dueBucket, formatDue } from './dates'
import { buildIndex } from './derive'
import { DEFAULT_FILTERS, filterTasks, filtersFromParams, filtersToParams, groupTasks } from './filters'
import { plural } from './text'
import { EMPTY_SNAPSHOT, type Snapshot, type Task } from './types'

const at = '2026-01-01T00:00:00.000Z'
const today = '2026-12-25'

function task(id: string, patch: Partial<Task> = {}): Task {
  return {
    id,
    project_id: 'p1',
    title: id,
    notes: '',
    status: 'todo',
    priority: 'medium',
    due_date: null,
    completed_at: null,
    created_at: at,
    updated_at: at,
    ...patch,
  }
}

const data: Snapshot = {
  ...EMPTY_SNAPSHOT,
  companies: [
    { id: 'c1', name: 'Alfa Stavby', color: '#000000', note: '', created_at: at, updated_at: at },
    { id: 'c2', name: 'Vinárstvo Gama', color: '#000000', note: '', created_at: at, updated_at: at },
  ],
  projects: [
    { id: 'p1', company_id: 'c1', name: 'Bytový dom', description: '', status: 'active', due_date: null, created_at: at, updated_at: at },
    { id: 'p2', company_id: 'c2', name: 'E-shop', description: '', status: 'active', due_date: null, created_at: at, updated_at: at },
  ],
  tasks: [
    task('overdue', { title: 'Podpísať zmluvu', due_date: '2026-12-20', priority: 'high' }),
    task('today', { title: 'Objednať lešenie', due_date: today }),
    task('soon', { title: 'Žiadosť o dotáciu', due_date: '2026-12-30', project_id: 'p2', notes: 'Príloha č. 3' }),
    task('later', { title: 'Harmonogram', due_date: '2027-03-01' }),
    task('none', { title: 'Bez termínu', project_id: 'p2' }),
    task('done', { title: 'Hotová po termíne', status: 'done', due_date: '2026-12-01', completed_at: at }),
  ],
  subtasks: [
    { id: 's1', task_id: 'later', title: 'Skontrolovať míľniky', is_done: false, position: 0, created_at: at, updated_at: at },
  ],
  attachments: [],
}
const index = buildIndex(data)
const ids = (tasks: Task[]) => tasks.map((t) => t.id).sort()
const run = (patch: Partial<typeof DEFAULT_FILTERS>) => ids(filterTasks(data.tasks, index, { ...DEFAULT_FILTERS, ...patch }, today))

describe('filterTasks', () => {
  it('predvolene ukazuje iba otvorené úlohy', () => {
    expect(run({})).toEqual(['later', 'none', 'overdue', 'soon', 'today'])
    expect(run({ status: 'all' })).toHaveLength(6)
    expect(run({ status: 'done' })).toEqual(['done'])
  })

  it('filtruje podľa firmy cez projekt', () => {
    expect(run({ companyId: 'c2' })).toEqual(['none', 'soon'])
  })

  it('filtruje podľa termínu', () => {
    expect(run({ due: 'overdue' })).toEqual(['overdue'])
    expect(run({ due: 'today' })).toEqual(['today'])
    expect(run({ due: 'week' })).toEqual(['soon', 'today'])
    expect(run({ due: 'month' })).toEqual(['soon', 'today'])
    expect(run({ due: 'none' })).toEqual(['none'])
  })

  it('dokončená úloha sa nepovažuje za úlohu po termíne', () => {
    expect(run({ due: 'overdue', status: 'all' })).toEqual(['overdue'])
  })

  it('filtruje podľa priority', () => {
    expect(run({ priority: 'high' })).toEqual(['overdue'])
  })

  it('hľadá bez ohľadu na diakritiku a veľkosť písmen', () => {
    expect(run({ query: 'ziadost' })).toEqual(['soon'])
    expect(run({ query: 'ŽIADOSŤ' })).toEqual(['soon'])
  })

  it('hľadá aj v poznámkach, podúlohách, názve projektu a firmy', () => {
    expect(run({ query: 'priloha' })).toEqual(['soon'])
    expect(run({ query: 'milniky' })).toEqual(['later'])
    expect(run({ query: 'e-shop' })).toEqual(['none', 'soon'])
    expect(run({ query: 'vinarstvo' })).toEqual(['none', 'soon'])
    expect(run({ query: 'alfa zmluvu' })).toEqual(['overdue'])
  })
})

describe('groupTasks', () => {
  it('zoradí skupiny od najnaliehavejšej', () => {
    const groups = groupTasks(data.tasks, today)
    expect(groups.map((g) => g.key)).toEqual(['overdue', 'today', 'soon', 'later', 'none', 'done'])
  })
})

describe('filtre v adrese', () => {
  it('predvolené hodnoty adresu nezaťažujú', () => {
    expect(filtersToParams(DEFAULT_FILTERS).toString()).toBe('')
  })
  it('prežijú cestu tam a späť', () => {
    const f = { query: 'zmluva', companyId: 'c1', status: 'all', due: 'week', priority: 'high' } as const
    expect(filtersFromParams(filtersToParams(f))).toEqual(f)
  })
  it('neznáme hodnoty nahradia predvolenými', () => {
    expect(filtersFromParams(new URLSearchParams('stav=xyz&termin=zajtra'))).toEqual(DEFAULT_FILTERS)
  })
})

describe('dátumy', () => {
  it('zaraďuje termíny voči dnešku', () => {
    expect(dueBucket(null, today)).toBe('none')
    expect(dueBucket('2026-12-24', today)).toBe('overdue')
    expect(dueBucket(today, today)).toBe('today')
    expect(dueBucket('2027-01-01', today)).toBe('soon')
    expect(dueBucket('2027-01-02', today)).toBe('later')
  })
  it('pripočítava dni cez hranicu roka', () => {
    expect(addDays('2026-12-30', 3)).toBe('2027-01-02')
    expect(addDays('2027-03-01', -1)).toBe('2027-02-28')
  })
  it('píše termíny po slovensky', () => {
    expect(formatDue(today, today)).toBe('Dnes')
    expect(formatDue('2026-12-26', today)).toBe('Zajtra')
    expect(formatDue('2026-12-24', today)).toBe('Včera')
    expect(formatDue('2027-02-08', today)).toBe('8. 2. 2027')
  })
})

describe('plural', () => {
  it('skloňuje podľa slovenských pravidiel', () => {
    expect([1, 2, 4, 5, 0, 12].map((n) => plural(n, 'úloha', 'úlohy', 'úloh'))).toEqual([
      'úloha',
      'úlohy',
      'úlohy',
      'úloh',
      'úloh',
      'úloh',
    ])
  })
})
