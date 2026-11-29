import { createClient } from '@supabase/supabase-js'
import { SUPABASE_URL, SUPABASE_KEY } from './config.js'

export const configured = Boolean(SUPABASE_URL && SUPABASE_KEY)
export const supabase = configured ? createClient(SUPABASE_URL, SUPABASE_KEY) : null
