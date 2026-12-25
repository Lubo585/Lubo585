import { createContext, useContext } from 'react'

export interface UiActions {
  /** Otvorí detail úlohy v bočnom paneli. */
  openTask: (id: string) => void
  /** Otvorí formulár novej úlohy, voliteľne s predvoleným projektom. */
  newTask: (defaults?: { projectId?: string }) => void
}

export const UiContext = createContext<UiActions>({ openTask: () => {}, newTask: () => {} })

export function useUi(): UiActions {
  return useContext(UiContext)
}
