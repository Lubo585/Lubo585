import { createContext, useContext } from 'react'

/** Osobné nastavenia – zatiaľ iba oslovenie, ktorým aplikácia zdraví. */
export interface Profile {
  name: string
  /** Vráti text chyby alebo null, ak sa uloženie podarilo. */
  setName: (name: string) => Promise<string | null>
}

export const ProfileContext = createContext<Profile>({ name: '', setName: async () => null })

export function useProfile(): Profile {
  return useContext(ProfileContext)
}
