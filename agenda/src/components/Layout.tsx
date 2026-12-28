import {
  Building2,
  CloudOff,
  FolderKanban,
  Gem,
  HeartHandshake,
  Landmark,
  LayoutDashboard,
  LayoutGrid,
  ListChecks,
  LoaderCircle,
  Plus,
  Search,
  Settings,
  Skull,
  Target,
  X,
  type LucideIcon,
} from 'lucide-react'
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate, useSearchParams } from 'react-router'
import { useStore } from '../state/StoreContext'
import { UiContext, type UiActions } from '../state/ui'
import { Backdrop } from './Backdrop'
import { NewTaskDialog } from './forms'
import { notifyRouteCommitted } from './motion'
import { TaskDrawer } from './TaskDrawer'

interface NavItem {
  to: string
  label: string
  icon: LucideIcon
}

const NAV: NavItem[] = [
  { to: '/', label: 'Prehľad', icon: LayoutDashboard },
  { to: '/ulohy', label: 'Úlohy', icon: ListChecks },
  { to: '/ciele', label: 'Ciele', icon: Target },
  { to: '/projekty', label: 'Projekty', icon: FolderKanban },
  { to: '/firmy', label: 'Firmy', icon: Building2 },
  { to: '/podakovanie', label: 'Poďakovanie', icon: HeartHandshake },
  { to: '/banditi', label: 'Banditi', icon: Skull },
  { to: '/uvery', label: 'Úvery', icon: Landmark },
  { to: '/majetok', label: 'Majetok', icon: Gem },
  { to: '/nastavenia', label: 'Nastavenia', icon: Settings },
]

// Na telefóne je päť položiek dole; ostatné sekcie sú pod položkou „Viac“.
const MOBILE_NAV: NavItem[] = [
  NAV[0],
  NAV[1],
  NAV[2],
  { to: '/banditi', label: 'Banditi', icon: Skull },
  { to: '/viac', label: 'Viac', icon: LayoutGrid },
]
// V osobných sekciách má každá stránka vlastné „Pridať“; tlačidlo novej úlohy by tam len zavadzalo.
const NO_TASK_BUTTON = ['/podakovanie', '/banditi', '/uvery', '/majetok', '/viac', '/nastavenia']
const MORE_PATHS = ['/viac', '/podakovanie', '/uvery', '/majetok', '/projekty', '/firmy', '/nastavenia']

function Logo() {
  return (
    <span className="flex items-center gap-2.5">
      <img src="./favicon.svg" alt="" className="size-8 rounded-[0.55rem]" />
      <span className="text-lg font-extrabold tracking-tight">Agenda</span>
    </span>
  )
}

/** Vyhľadávanie je dostupné odvšadiaľ – písanie rovno prepne na zoznam úloh. */
function SearchBox() {
  const location = useLocation()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const onTasks = location.pathname === '/ulohy'
  const value = onTasks ? (params.get('q') ?? '') : ''

  const change = (q: string) => {
    const next = new URLSearchParams(onTasks ? params : undefined)
    if (q) next.set('q', q)
    else next.delete('q')
    next.delete('uloha')
    navigate({ pathname: '/ulohy', search: next.toString() }, { replace: onTasks })
  }

  return (
    <div className="relative min-w-0 flex-1 lg:max-w-md">
      <Search size={17} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" aria-hidden />
      <input
        type="search"
        value={value}
        onChange={(e) => change(e.target.value)}
        placeholder="Hľadať úlohy, projekty, firmy…"
        aria-label="Hľadať"
        enterKeyHint="search"
        className="field pl-9 pr-9 [&::-webkit-search-cancel-button]:hidden"
      />
      {value && (
        <button
          type="button"
          onClick={() => change('')}
          aria-label="Vymazať hľadanie"
          className="absolute right-1 top-1/2 flex size-8 -translate-y-1/2 items-center justify-center rounded-lg text-muted hover:text-ink"
        >
          <X size={16} aria-hidden />
        </button>
      )}
    </div>
  )
}

export function Layout() {
  const { store, data, status, offline, today } = useStore()
  const [params, setParams] = useSearchParams()
  const location = useLocation()
  const navigate = useNavigate()
  const [newTask, setNewTask] = useState<{ projectId?: string } | null>(null)

  // Dá vedieť plynulému prechodu medzi stránkami, že nová stránka je už vykreslená.
  useLayoutEffect(() => {
    notifyRouteCommitted()
  }, [location])

  const taskId = params.get('uloha')
  const closing = useRef(false)
  useEffect(() => {
    closing.current = false
  }, [taskId])

  const openTask = useCallback(
    (id: string) => {
      const next = new URLSearchParams(params)
      next.set('uloha', id)
      next.delete('nova')
      // Detail je samostatný krok v histórii, takže ho na telefóne zavrie aj tlačidlo späť.
      setParams(next, { state: { drawer: true } })
    },
    [params, setParams],
  )

  const closeTask = useCallback(() => {
    if (closing.current) return
    closing.current = true
    if ((location.state as { drawer?: boolean } | null)?.drawer) {
      navigate(-1)
    } else {
      const next = new URLSearchParams(params)
      next.delete('uloha')
      setParams(next, { replace: true })
    }
  }, [location.state, navigate, params, setParams])

  // Skratka z ikony aplikácie: #/ulohy?nova=1 otvorí formulár novej úlohy.
  const newFromLink = params.get('nova') !== null
  const newTaskForm = newTask ?? (newFromLink ? {} : null)
  const closeNewTask = () => {
    setNewTask(null)
    if (newFromLink) {
      const next = new URLSearchParams(params)
      next.delete('nova')
      setParams(next, { replace: true })
    }
  }

  const ui = useMemo<UiActions>(() => ({ openTask, newTask: (defaults) => setNewTask(defaults ?? {}) }), [openTask])

  const overdue = useMemo(
    () => data.tasks.filter((t) => t.status !== 'done' && t.due_date !== null && t.due_date < today).length,
    [data.tasks, today],
  )

  return (
    <UiContext.Provider value={ui}>
      {status === 'ready' && <Backdrop />}
      <div className="min-h-dvh lg:pl-60">
        <aside className="glass-bar fixed inset-y-0 left-0 hidden w-60 flex-col border-r border-line px-3 py-5 lg:flex">
          <Link to="/" className="mb-6 px-2">
            <Logo />
          </Link>
          <nav className="flex flex-1 flex-col gap-0.5" aria-label="Hlavná navigácia">
            {NAV.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-xl px-3 py-2 font-semibold transition-colors ${
                    item.to === '/nastavenia' ? 'mt-auto' : ''
                  } ${isActive ? 'bg-accent-soft text-accent' : 'text-muted hover:bg-sunken hover:text-ink'}`
                }
              >
                <item.icon size={18} aria-hidden />
                {item.label}
                {item.to === '/ulohy' && overdue > 0 && (
                  <span className="chip ml-auto bg-danger-soft text-danger tabular-nums" title="Úlohy po termíne">
                    {overdue}
                  </span>
                )}
              </NavLink>
            ))}
          </nav>
        </aside>

        <header className="glass-head sticky top-0 z-30 border-b border-line bg-bg/90 px-4 pt-[env(safe-area-inset-top)] backdrop-blur lg:px-8">
          <div className="mx-auto flex h-14 max-w-5xl items-center gap-3">
            <Link to="/" className="flex-none lg:hidden" aria-label="Agenda – prehľad">
              <img src="./favicon.svg" alt="" className="size-8 rounded-[0.55rem]" />
            </Link>
            <SearchBox />
            <Link to="/nastavenia" className="btn btn-ghost btn-icon -mr-2 flex-none text-muted lg:hidden" aria-label="Nastavenia">
              <Settings size={20} aria-hidden />
            </Link>
            <button type="button" className="btn btn-primary ml-auto hidden lg:inline-flex" onClick={() => setNewTask({})}>
              <Plus size={18} aria-hidden />
              Nová úloha
            </button>
          </div>
        </header>

        {store.backend.mode === 'demo' && (
          <div className="border-b border-line bg-warn-soft px-4 py-1.5 text-center text-xs font-medium text-warn lg:px-8">
            Ukážkový režim – údaje sú uložené iba v tomto prehliadači.{' '}
            <Link to="/nastavenia" className="underline">
              Viac
            </Link>
          </div>
        )}
        {offline && (
          <div className="flex items-center justify-center gap-2 border-b border-line bg-sunken px-4 py-1.5 text-xs font-medium text-muted lg:px-8">
            <CloudOff size={14} aria-hidden />
            Bez pripojenia – zobrazujú sa naposledy načítané údaje.
            <button type="button" className="underline" onClick={() => void store.reload()}>
              Skúsiť znova
            </button>
          </div>
        )}

        <main className="mx-auto max-w-5xl px-4 pb-32 pt-5 lg:px-8 lg:pb-12 lg:pt-7">
          {status === 'loading' && (
            <div className="flex items-center justify-center gap-2 py-24 text-muted">
              <LoaderCircle size={18} className="animate-spin" aria-hidden />
              Načítavam údaje…
            </div>
          )}
          {status === 'error' && (
            <div className="card mx-auto mt-10 max-w-md p-6 text-center">
              <p className="font-semibold">Údaje sa nepodarilo načítať</p>
              <p className="mt-1 text-sm text-muted">Skontrolujte pripojenie na internet a skúste to znova.</p>
              <button type="button" className="btn btn-primary mt-4" onClick={() => void store.reload()}>
                Skúsiť znova
              </button>
            </div>
          )}
          {status === 'ready' && (
            <div key={location.pathname} className="page-enter">
              <Outlet />
            </div>
          )}
        </main>

        {!NO_TASK_BUTTON.some((path) => location.pathname.startsWith(path)) && (
          <button
            type="button"
            onClick={() => setNewTask({})}
            aria-label="Nová úloha"
            className="fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom))] right-4 z-30 flex size-14 items-center justify-center rounded-2xl bg-accent text-accent-ink shadow-lg shadow-black/20 lg:hidden"
          >
            <Plus size={26} aria-hidden />
          </button>
        )}

        <nav
          className="glass-bar fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-line pb-[env(safe-area-inset-bottom)] lg:hidden"
          aria-label="Hlavná navigácia"
        >
          {MOBILE_NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                `relative flex h-16 flex-col items-center justify-center gap-1 text-[0.68rem] font-semibold transition-colors ${
                  isActive || (item.to === '/viac' && MORE_PATHS.some((path) => location.pathname.startsWith(path)))
                    ? 'text-accent'
                    : 'text-muted'
                }`
              }
            >
              <span className="relative">
                <item.icon size={21} aria-hidden />
                {item.to === '/ulohy' && overdue > 0 && (
                  <span className="absolute -right-2.5 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-danger px-1 text-[0.6rem] font-bold text-white tabular-nums">
                    {overdue}
                  </span>
                )}
              </span>
              {item.label}
            </NavLink>
          ))}
        </nav>
      </div>

      <TaskDrawer taskId={status === 'ready' ? taskId : null} onClose={closeTask} />
      {newTaskForm && status === 'ready' && (
        <NewTaskDialog defaultProjectId={newTaskForm.projectId} onClose={closeNewTask} />
      )}
    </UiContext.Provider>
  )
}
