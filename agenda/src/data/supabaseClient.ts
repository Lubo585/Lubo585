import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
// Verejný kľúč – novší „publishable“ aj starší „anon“. Bezpečnosť stojí na prihlásení a RLS.
const key = (import.meta.env.VITE_SUPABASE_ANON_KEY ?? import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY) as
  | string
  | undefined

/** null = aplikácia beží v ukážkovom režime bez servera. */
export const supabase: SupabaseClient | null = url && key ? createClient(url, key) : null
