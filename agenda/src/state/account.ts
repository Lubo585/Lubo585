import { createContext, useContext } from 'react'

/** Prihlásený používateľ v cloudovom režime; null v ukážkovom režime. */
export interface Account {
  email: string
  signOut: () => Promise<void>
  changePassword: (password: string) => Promise<string | null>
}

export const AccountContext = createContext<Account | null>(null)

export function useAccount(): Account | null {
  return useContext(AccountContext)
}
