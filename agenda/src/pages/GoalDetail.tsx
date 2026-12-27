import {
  ArrowLeft,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  ImagePlus,
  LoaderCircle,
  Pencil,
  Plus,
  RotateCcw,
  Star,
  Trash2,
  Trophy,
  X,
} from 'lucide-react'
import { useEffect, useRef, useState, type CSSProperties, type DragEvent, type FormEvent } from 'react'
import { Navigate, useParams } from 'react-router'
import { useConfirm } from '../components/confirm'
import { AutoTextarea, useDraft } from '../components/fields'
import { countdownLabel, FadeImage, GoalCover, GoalDialog, useStoredImage } from '../components/goals'
import { CountUp, ProgressRing, useSmoothNavigate } from '../components/motion'
import { CheckCircle } from '../components/ui'
import { formatDate } from '../lib/dates'
import { GOAL_CATEGORY_LABEL, type Goal, type GoalImage, type GoalStep } from '../lib/types'
import { useStore } from '../state/StoreContext'

function StepRow({ step }: { step: GoalStep }) {
  const { store, today } = useStore()
  const title = useDraft(step.title, (next) => {
    const text = next.trim()
    if (text) store.updateGoalStep(step.id, { title: text })
  })
  const late = !step.is_done && step.due_date !== null && step.due_date < today

  return (
    <li className="flex items-start gap-3 py-2.5">
      <span className="mt-1.5">
        <CheckCircle
          checked={step.is_done}
          onToggle={() => store.toggleGoalStep(step.id)}
          label={step.is_done ? 'Označiť krok ako nehotový' : 'Označiť krok ako hotový'}
        />
      </span>
      <div className="min-w-0 flex-1">
        <AutoTextarea
          aria-label="Názov kroku"
          rows={1}
          className={`block w-full resize-none rounded-md bg-transparent py-1 font-semibold leading-snug outline-none focus-visible:bg-sunken focus-visible:px-2 ${
            step.is_done ? 'text-muted line-through' : ''
          }`}
          value={title.draft}
          onChange={(e) => title.setDraft(e.target.value.replace(/\n/g, ' '))}
          onFocus={title.bind.onFocus}
          onBlur={() => {
            title.bind.onBlur()
            if (!title.draft.trim()) title.setDraft(step.title)
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault()
              e.currentTarget.blur()
            }
          }}
          maxLength={300}
        />
        <label className={`flex w-fit items-center gap-1.5 text-xs font-medium ${late ? 'text-danger' : 'text-muted'}`}>
          <span className="sr-only">Termín kroku</span>
          <input
            type="date"
            className="rounded bg-transparent py-0.5 text-xs outline-none focus-visible:bg-sunken"
            value={step.due_date ?? ''}
            onChange={(e) => store.updateGoalStep(step.id, { due_date: e.target.value || null })}
          />
          {late && <span className="font-semibold">po termíne</span>}
        </label>
      </div>
      <button
        type="button"
        className="btn btn-ghost btn-icon -mr-2 text-muted"
        aria-label={`Zmazať krok „${step.title}“`}
        onClick={() => store.deleteGoalStep(step.id)}
      >
        <Trash2 size={16} aria-hidden />
      </button>
    </li>
  )
}

function Thumb({ image, cover, order, onOpen }: { image: GoalImage; cover: boolean; order: number; onOpen: () => void }) {
  const url = useStoredImage(image.storage_path)
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={`Otvoriť fotku ${image.file_name}`}
      className="goal-card rise group relative aspect-square overflow-hidden rounded-2xl bg-sunken"
      style={{ '--i': order } as CSSProperties}
    >
      <span className="goal-media absolute inset-0">
        {url && <FadeImage src={url} className="absolute inset-0 size-full object-cover" />}
      </span>
      {cover && (
        <span className="chip absolute left-2 top-2 bg-black/55 text-white backdrop-blur">
          <Star size={11} fill="currentColor" aria-hidden />
          Titulná
        </span>
      )}
    </button>
  )
}

/** Fotka na celú obrazovku s prechádzaním šípkami. */
function Lightbox({
  goal,
  images,
  imageId,
  onChange,
}: {
  goal: Goal
  images: GoalImage[]
  imageId: string
  onChange: (id: string | null) => void
}) {
  const { store } = useStore()
  const confirm = useConfirm()
  const ref = useRef<HTMLDialogElement>(null)
  const position = images.findIndex((i) => i.id === imageId)
  const image = images[position]
  const url = useStoredImage(image?.storage_path)

  useEffect(() => {
    const dialog = ref.current
    if (dialog && !dialog.open) dialog.showModal()
  }, [])

  // Fotku medzitým mohlo zmazať iné zariadenie.
  useEffect(() => {
    if (!image) onChange(null)
  }, [image, onChange])

  // Šípky fungujú bez ohľadu na to, ktoré tlačidlo má práve fokus.
  useEffect(() => {
    if (images.length < 2 || position < 0) return
    const onKey = (e: KeyboardEvent) => {
      const delta = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0
      if (delta !== 0) onChange(images[(position + delta + images.length) % images.length].id)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [images, position, onChange])

  if (!image) return null
  const step = (delta: number) => onChange(images[(position + delta + images.length) % images.length].id)
  const isCover = goal.cover_image_id === image.id

  const remove = async () => {
    const ok = await confirm({
      title: 'Zmazať fotku?',
      message: 'Fotka sa natrvalo odstráni z tohto cieľa.',
      confirmLabel: 'Zmazať',
      danger: true,
    })
    if (!ok) return
    const next = images.length > 1 ? images[(position + 1) % images.length].id : null
    store.deleteGoalImage(image.id)
    onChange(next)
  }

  return (
    <dialog
      ref={ref}
      className="lightbox m-0 h-dvh max-h-none w-screen max-w-none bg-transparent p-0 text-white"
      aria-label="Fotka cieľa"
      onCancel={(e) => {
        e.preventDefault()
        onChange(null)
      }}
    >
      <div className="flex h-full flex-col">
        <div className="flex items-center gap-2 px-3 pb-2 pt-[calc(0.75rem+env(safe-area-inset-top))]">
          <span className="px-2 text-sm font-semibold tabular-nums text-white/70">
            {position + 1} / {images.length}
          </span>
          <button
            type="button"
            className="btn btn-ghost ml-auto text-white hover:bg-white/10"
            aria-pressed={isCover}
            onClick={() => {
              if (!isCover) store.updateGoal(goal.id, { cover_image_id: image.id })
            }}
          >
            <Star size={16} fill={isCover ? 'currentColor' : 'none'} aria-hidden />
            {isCover ? 'Titulná fotka' : 'Nastaviť ako titulnú'}
          </button>
          <button type="button" className="btn btn-ghost btn-icon text-white hover:bg-white/10" aria-label="Zmazať fotku" onClick={() => void remove()}>
            <Trash2 size={18} aria-hidden />
          </button>
          <button type="button" className="btn btn-ghost btn-icon text-white hover:bg-white/10" aria-label="Zavrieť" onClick={() => onChange(null)}>
            <X size={20} aria-hidden />
          </button>
        </div>
        <div
          className="relative flex min-h-0 flex-1 items-center justify-center px-3 pb-[calc(1rem+env(safe-area-inset-bottom))]"
          onClick={(e) => {
            if (e.target === e.currentTarget) onChange(null)
          }}
        >
          {url ? (
            <FadeImage key={image.id} src={url} alt={image.file_name} className="max-h-full max-w-full rounded-xl object-contain shadow-2xl" />
          ) : (
            <LoaderCircle size={28} className="animate-spin text-white/60" aria-label="Načítavam fotku" />
          )}
          {images.length > 1 && (
            <>
              <button
                type="button"
                className="absolute left-3 top-1/2 flex size-11 -translate-y-1/2 items-center justify-center rounded-full bg-black/45 backdrop-blur transition-colors hover:bg-black/70"
                aria-label="Predchádzajúca fotka"
                onClick={() => step(-1)}
              >
                <ChevronLeft size={22} aria-hidden />
              </button>
              <button
                type="button"
                className="absolute right-3 top-1/2 flex size-11 -translate-y-1/2 items-center justify-center rounded-full bg-black/45 backdrop-blur transition-colors hover:bg-black/70"
                aria-label="Nasledujúca fotka"
                onClick={() => step(1)}
              >
                <ChevronRight size={22} aria-hidden />
              </button>
            </>
          )}
        </div>
      </div>
    </dialog>
  )
}

function Gallery({ goal }: { goal: Goal }) {
  const { store, index } = useStore()
  const images = index.imagesByGoal.get(goal.id) ?? []
  const [uploading, setUploading] = useState(0)
  const [dragging, setDragging] = useState(false)
  const [viewer, setViewer] = useState<string | null>(null)
  const input = useRef<HTMLInputElement>(null)

  const addFiles = async (files: File[]) => {
    const photos = files.filter((f) => f.type.startsWith('image/') || /\.(jpe?g|png|webp|heic|heif|avif|gif)$/i.test(f.name))
    if (photos.length === 0) return
    setUploading((n) => n + photos.length)
    for (const file of photos) {
      try {
        await store.addGoalImage(goal.id, file)
      } finally {
        setUploading((n) => n - 1)
      }
    }
  }

  const onDrop = (e: DragEvent) => {
    e.preventDefault()
    setDragging(false)
    void addFiles([...e.dataTransfer.files])
  }

  return (
    <section
      aria-labelledby="gallery-title"
      onDragOver={(e) => {
        e.preventDefault()
        setDragging(true)
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={onDrop}
    >
      <div className="mb-2 flex items-baseline justify-between gap-3">
        <h2 id="gallery-title" className="section-title">
          Vizualizácia
        </h2>
        {images.length > 0 && <span className="text-xs text-muted tabular-nums">{images.length} fotiek</span>}
      </div>
      <div className={`grid grid-cols-3 gap-2 rounded-3xl transition-shadow ${dragging ? 'shadow-[0_0_0_3px_var(--accent)]' : ''}`}>
        {images.map((image, i) => (
          <Thumb key={image.id} image={image} cover={goal.cover_image_id === image.id} order={i} onOpen={() => setViewer(image.id)} />
        ))}
        {Array.from({ length: uploading }, (_, i) => (
          <div key={`up-${i}`} className="flex aspect-square items-center justify-center rounded-2xl bg-sunken text-muted">
            <LoaderCircle size={22} className="animate-spin" aria-label="Nahrávam fotku" />
          </div>
        ))}
        <button
          type="button"
          onClick={() => input.current?.click()}
          className={`flex flex-col items-center justify-center gap-1.5 rounded-2xl border-2 border-dashed border-line px-2 text-center text-xs font-semibold text-muted transition-colors hover:border-accent hover:text-accent ${
            images.length + uploading === 0 ? 'col-span-3 py-10' : 'aspect-square'
          }`}
        >
          <ImagePlus size={24} aria-hidden />
          {images.length + uploading === 0 ? 'Pridajte fotky, ktoré vám cieľ pripomenú' : 'Pridať fotky'}
        </button>
      </div>
      <p className="mt-2 text-xs text-muted">
        Fotky sú súkromné – vidíte ich iba vy po prihlásení. Prvá fotka sa nastaví ako titulná.
      </p>
      <input
        ref={input}
        type="file"
        accept="image/*"
        multiple
        hidden
        onChange={(e) => {
          void addFiles([...(e.target.files ?? [])])
          e.target.value = ''
        }}
      />
      {viewer && <Lightbox goal={goal} images={images} imageId={viewer} onChange={setViewer} />}
    </section>
  )
}

export function GoalDetail() {
  const { id } = useParams()
  const { store, index, today } = useStore()
  const confirm = useConfirm()
  const go = useSmoothNavigate()
  const [editing, setEditing] = useState(false)
  const [stepTitle, setStepTitle] = useState('')
  const [stepDue, setStepDue] = useState('')

  const goal = id ? index.goalById.get(id) : undefined
  const why = useDraft(goal?.why ?? '', (next) => {
    if (goal) store.updateGoal(goal.id, { why: next.trim() })
  })

  if (!goal) return <Navigate to="/ciele" replace />

  const steps = index.stepsByGoal.get(goal.id) ?? []
  const progress = index.goalProgress.get(goal.id)!
  const done = goal.status === 'done'
  const back = `/ciele?rok=${goal.year}`

  const addStep = (e: FormEvent) => {
    e.preventDefault()
    const title = stepTitle.trim()
    if (!title) return
    store.addGoalStep(goal.id, title, stepDue || null)
    setStepTitle('')
  }

  const remove = async () => {
    const ok = await confirm({
      title: 'Zmazať cieľ?',
      message: `Cieľ „${goal.title}“ sa natrvalo zmaže vrátane krokov a fotiek.`,
      confirmLabel: 'Zmazať cieľ',
      danger: true,
    })
    if (!ok) return
    store.deleteGoal(goal.id)
    go(back)
  }

  return (
    <>
      <div className="relative overflow-hidden rounded-3xl text-white shadow-sm">
        <GoalCover goal={goal} className="h-72 w-full sm:h-80 lg:h-[26rem]" kenburns />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-black/30" />
        <div className="absolute inset-x-0 top-0 flex items-center justify-between gap-2 p-3 lg:p-4">
          <a
            href={`#${back}`}
            onClick={(e) => {
              e.preventDefault()
              go(back)
            }}
            className="flex h-10 items-center gap-1.5 rounded-full bg-black/35 pl-2.5 pr-4 text-sm font-semibold backdrop-blur-md transition-colors hover:bg-black/55"
          >
            <ArrowLeft size={18} aria-hidden />
            Plán {goal.year}
          </a>
          <button
            type="button"
            onClick={() => setEditing(true)}
            className="flex h-10 items-center gap-1.5 rounded-full bg-black/35 px-4 text-sm font-semibold backdrop-blur-md transition-colors hover:bg-black/55"
          >
            <Pencil size={15} aria-hidden />
            Upraviť
          </button>
        </div>
        <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 p-5 lg:p-7">
          <div className="rise min-w-0" style={{ '--i': 1 } as CSSProperties}>
            <span className="chip bg-white/20 text-white backdrop-blur-md">
              {GOAL_CATEGORY_LABEL[goal.category]} · {goal.year}
            </span>
            <h1 className="mt-2 text-balance text-2xl font-extrabold leading-tight tracking-tight drop-shadow sm:text-3xl lg:text-4xl">
              {goal.title}
            </h1>
            <p className="mt-1.5 flex flex-wrap items-center gap-x-2 text-sm font-medium text-white/80">
              {done ? (
                <span className="flex items-center gap-1.5 font-bold text-white">
                  <Trophy size={15} aria-hidden />
                  Cieľ je splnený
                </span>
              ) : goal.target_date ? (
                <>
                  <CalendarDays size={14} aria-hidden />
                  {formatDate(goal.target_date)} · {countdownLabel(goal.target_date, today)}
                </>
              ) : (
                'Bez cieľového dátumu'
              )}
            </p>
          </div>
          {[
            { size: 64, stroke: 5, wrap: 'sm:hidden', text: 'text-base', icon: 22 },
            { size: 92, stroke: 7, wrap: 'hidden sm:block', text: 'text-xl', icon: 30 },
          ].map((ring) => (
            <span key={ring.size} className={`flex-none ${ring.wrap}`}>
              <ProgressRing
                percent={progress.percent}
                size={ring.size}
                stroke={ring.stroke}
                label={`Splnené na ${progress.percent} %`}
                className="drop-shadow-lg"
              >
                {done ? (
                  <Trophy key="done" size={ring.icon} className="pop" aria-hidden />
                ) : (
                  <span className={`${ring.text} font-extrabold`}>
                    <CountUp value={progress.percent} />
                    <span className="text-[0.7em]">%</span>
                  </span>
                )}
              </ProgressRing>
            </span>
          ))}
        </div>
      </div>

      <div className="rise mt-4 flex flex-wrap items-center gap-2" style={{ '--i': 2 } as CSSProperties}>
        <button type="button" className={`btn ${done ? '' : 'btn-primary'}`} onClick={() => store.toggleGoalDone(goal.id)}>
          {done ? <RotateCcw size={16} aria-hidden /> : <Trophy size={16} aria-hidden />}
          {done ? 'Znova otvoriť' : 'Označiť ako splnený'}
        </button>
        <span className="text-sm text-muted tabular-nums">
          hotové kroky: {progress.doneSteps}/{progress.totalSteps}
        </span>
        <button type="button" className="btn btn-ghost ml-auto text-danger" onClick={() => void remove()}>
          <Trash2 size={16} aria-hidden />
          Zmazať
        </button>
      </div>

      <div className="mt-7 grid gap-8 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <div className="rise space-y-8" style={{ '--i': 3 } as CSSProperties}>
          <section aria-labelledby="why-title">
            <h2 id="why-title" className="section-title mb-2">
              Prečo to chcem
            </h2>
            <AutoTextarea
              aria-labelledby="why-title"
              className="field min-h-20 resize-none leading-relaxed"
              placeholder="Napíšte si, čo vám tento cieľ prinesie. V ťažších dňoch sa k tomu vrátite."
              value={why.draft}
              onChange={(e) => why.setDraft(e.target.value)}
              onFocus={why.bind.onFocus}
              onBlur={why.bind.onBlur}
            />
          </section>

          <section aria-labelledby="steps-title">
            <h2 id="steps-title" className="section-title mb-1">
              Kroky k cieľu
            </h2>
            {steps.length > 0 ? (
              <ul className="divide-y divide-line">
                {steps.map((step) => (
                  <StepRow key={step.id} step={step} />
                ))}
              </ul>
            ) : (
              <p className="py-3 text-sm text-muted">
                Rozdeľte si cieľ na menšie kroky. Percento splnenia sa počíta z toho, koľko z nich je hotových.
              </p>
            )}
            <form onSubmit={addStep} className="mt-3 flex flex-wrap gap-2">
              <input
                className="field min-w-40 flex-1"
                placeholder="Pridať krok…"
                aria-label="Nový krok"
                value={stepTitle}
                onChange={(e) => setStepTitle(e.target.value)}
                maxLength={300}
              />
              <input
                type="date"
                className="field w-auto"
                aria-label="Termín nového kroku"
                value={stepDue}
                onChange={(e) => setStepDue(e.target.value)}
              />
              <button type="submit" className="btn" disabled={!stepTitle.trim()}>
                <Plus size={16} aria-hidden />
                Pridať
              </button>
            </form>
          </section>
        </div>

        <div className="rise" style={{ '--i': 4 } as CSSProperties}>
          <Gallery goal={goal} />
        </div>
      </div>

      {editing && <GoalDialog goal={goal} defaultYear={goal.year} onClose={() => setEditing(false)} />}
    </>
  )
}
