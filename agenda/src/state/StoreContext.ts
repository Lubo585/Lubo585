import { createContext, useContext } from 'react'
import type { DataIndex } from '../lib/derive'
import type { Snapshot } from '../lib/types'
import type { DataStore, StoreView } from './store'

export interface StoreValue {
  store: DataStore
  data: Snapshot
  index: DataIndex
  status: StoreView['status']
  offline: boolean
  /** Dnešný dátum (RRRR-MM-DD); obnovuje sa po polnoci a pri návrate do aplikácie. */
  today: string
}

export const StoreContext = createContext<StoreValue | null>(null)

export function useStore(): StoreValue {
  const value = useContext(StoreContext)
  if (!value) throw new Error('useStore sa dá použiť iba vnútri StoreProvider.')
  return value
}
