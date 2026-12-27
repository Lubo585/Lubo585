import { describe, expect, it } from 'vitest'
import { buildIndex } from './derive'
import { projectProgress, statusFromSubtasks, taskProgress } from './progress'
import { EMPTY_SNAPSHOT, type Snapshot, type Subtask, type Task } from './types'

const at = '2026-01-01T00:00:00.000Z'

function task(id: string, status: Task['status'] = 'todo', projectId = 'p1'): Task {
  return {
    id,
    project_id: projectId,
    title: id,
    notes: '',
    status,
    priority: 'medium',
    due_date: null,
    completed_at: null,
    created_at: at,
    updated_at: at,
  }
}

function subs(taskId: string, done: number, total: number): Subtask[] {
  return Array.from({ length: total }, (_, i) => ({
    id: `${taskId}-s${i}`,
    task_id: taskId,
    title: `s${i}`,
    is_done: i < done,
    position: i,
    created_at: at,
    updated_at: at,
  }))
}

describe('taskProgress', () => {
  it('počíta podiel hotových podúloh', () => {
    expect(taskProgress(task('a'), subs('a', 1, 4)).percent).toBe(25)
    expect(taskProgress(task('a'), subs('a', 2, 3)).percent).toBe(67)
    expect(taskProgress(task('a'), subs('a', 0, 3)).percent).toBe(0)
  })

  it('úloha bez podúloh má 0 %, dokončená 100 %', () => {
    expect(taskProgress(task('a'), []).percent).toBe(0)
    expect(taskProgress(task('a', 'done'), []).percent).toBe(100)
  })

  it('dokončená úloha má 100 % aj s neodškrtnutými podúlohami', () => {
    const p = taskProgress(task('a', 'done'), subs('a', 1, 4))
    expect(p.percent).toBe(100)
    expect(p.doneSubtasks).toBe(1)
    expect(p.totalSubtasks).toBe(4)
  })
})

describe('projectProgress', () => {
  it('je priemerom percent úloh', () => {
    const tasks = [task('a'), task('b'), task('c', 'done')]
    const map = new Map([
      ['a', taskProgress(tasks[0], subs('a', 1, 2))], // 50 %
      ['b', taskProgress(tasks[1], [])], // 0 %
      ['c', taskProgress(tasks[2], [])], // 100 %
    ])
    const p = projectProgress(tasks, (t) => map.get(t.id)!)
    expect(p).toEqual({ percent: 50, doneTasks: 1, totalTasks: 3 })
  })

  it('prázdny projekt má 0 %', () => {
    expect(projectProgress([], () => taskProgress(task('x'), [])).percent).toBe(0)
  })

  it('zaokrúhľuje až výsledný priemer, nie jednotlivé úlohy', () => {
    // tri úlohy po 1/3 → presne 33 %, nie 3 × 33 / 3 so stratou
    const tasks = [task('a'), task('b'), task('c')]
    const p = projectProgress(tasks, (t) => taskProgress(t, subs(t.id, 1, 3)))
    expect(p.percent).toBe(33)
  })
})

describe('statusFromSubtasks', () => {
  it('všetko hotové → dokončená', () => {
    expect(statusFromSubtasks(task('a', 'in_progress'), subs('a', 3, 3))).toBe('done')
  })
  it('dokončená s nehotovou podúlohou → rozpracovaná', () => {
    expect(statusFromSubtasks(task('a', 'done'), subs('a', 2, 3))).toBe('in_progress')
  })
  it('nezačatá s prvou hotovou podúlohou → rozpracovaná', () => {
    expect(statusFromSubtasks(task('a', 'todo'), subs('a', 1, 3))).toBe('in_progress')
  })
  it('bez podúloh alebo bez zmeny nevracia nič', () => {
    expect(statusFromSubtasks(task('a', 'done'), [])).toBeNull()
    expect(statusFromSubtasks(task('a', 'todo'), subs('a', 0, 3))).toBeNull()
    expect(statusFromSubtasks(task('a', 'done'), subs('a', 3, 3))).toBeNull()
  })
})

describe('buildIndex', () => {
  it('spočíta percentá úloh aj projektov z jedného stavu údajov', () => {
    const data: Snapshot = {
      ...EMPTY_SNAPSHOT,
      companies: [{ id: 'c1', name: 'Firma', color: '#000000', note: '', created_at: at, updated_at: at }],
      projects: [
        { id: 'p1', company_id: 'c1', name: 'Projekt', description: '', status: 'active', due_date: null, created_at: at, updated_at: at },
      ],
      tasks: [task('a'), task('b', 'done')],
      subtasks: subs('a', 1, 4),
      attachments: [],
    }
    const index = buildIndex(data)
    expect(index.taskProgress.get('a')!.percent).toBe(25)
    expect(index.projectProgress.get('p1')).toEqual({ percent: 63, doneTasks: 1, totalTasks: 2 })
  })
})
