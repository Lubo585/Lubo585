import { createContext, useContext } from 'react'

/** Ako výrazne je koláž fotiek v pozadí vidieť. */
export type BackdropIntensity = 'soft' | 'medium' | 'strong'

export interface BackdropSettings {
  enabled: boolean
  intensity: BackdropIntensity
}

export const DEFAULT_BACKDROP: BackdropSettings = { enabled: true, intensity: 'medium' }

export function readBackdrop(raw: unknown): BackdropSettings {
  const value = (raw ?? {}) as { enabled?: unknown; intensity?: unknown }
  return {
    enabled: value.enabled !== false,
    intensity: value.intensity === 'soft' || value.intensity === 'strong' ? value.intensity : 'medium',
  }
}

/** Osobné nastavenia používateľa – oslovenie a vzhľad pozadia. */
export interface Profile {
  name: string
  /** Uloží oslovenie; vráti text chyby alebo null. */
  setName(name: string): Promise<string | null>
  backdrop: BackdropSettings
  setBackdrop(next: BackdropSettings): Promise<string | null>
}

export const ProfileContext = createContext<Profile>({
  name: '',
  setName: async () => null,
  backdrop: DEFAULT_BACKDROP,
  setBackdrop: async () => null,
})

export function useProfile(): Profile {
  return useContext(ProfileContext)
}
