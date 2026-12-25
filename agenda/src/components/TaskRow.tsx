import { ListChecks, Paperclip } from 'lucide-react'
import type { Task } from '../lib/types'
import { useStore } from '../state/StoreContext'
import { useUi } from '../state/ui'
import { CheckCircle, Dot, DueBadge, Percent, PriorityBadge, ProgressBar } from './ui'

export function TaskRow({ task, showProject = true }: { task: Task; showProject?: boolean }) {
  const { store, index, today } = useStore()
  const { openTask } = useUi()
  const project = index.projectById.get(task.project_id)
  const company = project ? index.companyById.get(project.company_id) : undefined
  const progress = index.taskProgress.get(task.id)
  const attachments = index.attachmentsByTask.get(task.id)?.length ?? 0
  const done = task.status === 'done'

  return (
    <li className="flex items-start gap-3 px-4 py-3 transition-colors hover:bg-sunken/60">
      <div className="pt-0.5">
        <CheckCircle
          checked={done}
          onToggle={() => store.toggleTaskDone(task.id)}
          label={done ? `Označiť „${task.title}“ ako nedokončenú` : `Označiť „${task.title}“ ako dokončenú`}
        />
      </div>
      <button type="button" onClick={() => openTask(task.id)} className="min-w-0 flex-1 text-left">
        <span className={`block font-semibold leading-snug ${done ? 'text-muted line-through' : ''}`}>{task.title}</span>
        <span className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
          {showProject && project && (
            <span className="inline-flex min-w-0 items-center gap-1.5">
              {company && <Dot color={company.color} className="size-2" />}
              <span className="truncate">
                {project.name}
                {company && <span className="hidden sm:inline"> · {company.name}</span>}
              </span>
            </span>
          )}
          <DueBadge due={task.due_date} today={today} done={done} />
          {!done && <PriorityBadge priority={task.priority} />}
          {progress && progress.totalSubtasks > 0 && (
            <span className="inline-flex items-center gap-1.5 font-medium">
              <ListChecks size={13} aria-hidden />
              <span className="tabular-nums">
                {progress.doneSubtasks}/{progress.totalSubtasks}
              </span>
              <ProgressBar percent={progress.percent} className="w-14" />
              <Percent value={progress.percent} />
            </span>
          )}
          {attachments > 0 && (
            <span className="inline-flex items-center gap-1 font-medium">
              <Paperclip size={12} aria-hidden />
              <span className="tabular-nums">{attachments}</span>
            </span>
          )}
        </span>
      </button>
    </li>
  )
}

export function TaskList({ tasks, showProject = true }: { tasks: Task[]; showProject?: boolean }) {
  return (
    <ul className="card divide-y divide-line overflow-hidden">
      {tasks.map((task) => (
        <TaskRow key={task.id} task={task} showProject={showProject} />
      ))}
    </ul>
  )
}
