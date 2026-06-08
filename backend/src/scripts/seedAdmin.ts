/**
 * Creates the initial admin login (idempotent-ish).
 * Run: npm run seed:admin   (from repo root or backend workspace)
 *
 * Reads SEED_ADMIN_EMAIL / SEED_ADMIN_PASSWORD / SEED_ADMIN_NAME from env.
 */
import 'dotenv/config'
import { supabaseAdmin } from '../lib/supabase.js'

const email = process.env.SEED_ADMIN_EMAIL
const password = process.env.SEED_ADMIN_PASSWORD
const fullName = process.env.SEED_ADMIN_NAME ?? 'Raito Admin'

if (!email || !password) {
  console.error('Set SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD in your .env')
  process.exit(1)
}

const { data, error } = await supabaseAdmin.auth.admin.createUser({
  email,
  password,
  email_confirm: true,
  user_metadata: { full_name: fullName, role: 'admin' },
})

if (error) {
  console.error('Failed to create admin user:', error.message)
  process.exit(1)
}

// Ensure the profile row reflects admin (the handle_new_user trigger also covers this).
await supabaseAdmin
  .from('profiles')
  .upsert({ id: data.user!.id, role: 'admin', full_name: fullName })

console.log(`✅ Admin created: ${email}  (id: ${data.user!.id})`)
process.exit(0)
