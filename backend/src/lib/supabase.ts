import { createClient } from '@supabase/supabase-js'
import { env } from './env.js'

/**
 * Service-role client — bypasses RLS. Use for all backend data operations.
 * NEVER expose this key to the client.
 */
export const supabaseAdmin = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
})

/**
 * Anon client — used only to verify a user's access token (getUser).
 */
export const supabaseAnon = createClient(env.SUPABASE_URL, env.SUPABASE_ANON_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
})
