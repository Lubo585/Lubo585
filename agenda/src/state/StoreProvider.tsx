import { useEffect, useMemo, useState, useSyncExternalStore, type ReactNode } from 'react'
import type { Backend } from '../data/backend'
import { todayStr } from '../lib/dates'
import { buildIndex } from '../lib/derive'
import { DataStore } from './store'
import { StoreContext } from './StoreContext'
import { useToast } from './toast'

function useToday(): string {
  const [today, setToday] = useState(todayStr)
  useEffect(() => {
    const refresh = () => setToday(todayStr())
    const timer = setInterval(refresh, 60_000)
    document.addEventListener('visibilitychange', refresh)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [])
  return today
}

export function StoreProvider({ backend, children }: { backend: Backend; children: ReactNode }) {
  const toast = useToast()
  const store = useMemo(() => new DataStore(backend, toast), [backend, toast])

  useEffect(() => {
    store.start()
    return () => store.stop()
  }, [store])

  const view = useSyncExternalStore(store.subscribe, store.getView)
  const index = useMemo(() => buildIndex(view.data), [view.data])
  const today = useToday()

  const value = useMemo(
    () => ({ store, data: view.data, index, status: view.status, offline: view.offline, today }),
    [store, view, index, today],
  )
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}
