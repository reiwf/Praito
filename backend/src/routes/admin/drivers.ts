import crypto from 'node:crypto'
import { Router } from 'express'
import { supabaseAdmin } from '../../lib/supabase.js'

// Driver-specific admin actions, mounted at `/drivers` before the generic CRUD router.
// Unmatched paths fall through to the CRUD router via next().
export const driverActionsRouter = Router()

// POST /api/admin/drivers/:id/invite — create a login for this driver and link it.
driverActionsRouter.post('/:id/invite', async (req, res) => {
  const { data: driver, error: e1 } = await supabaseAdmin
    .from('drivers')
    .select('*')
    .eq('id', req.params.id)
    .single()
  if (e1 || !driver) return res.status(404).json({ error: 'Driver not found' })
  if (driver.profile_id) return res.status(400).json({ error: 'Driver already has a login' })

  const email: string | undefined = req.body.email || driver.email
  if (!email) return res.status(400).json({ error: 'Driver has no email — add one first' })

  const password: string = req.body.password || crypto.randomBytes(6).toString('base64url')

  const { data: created, error } = await supabaseAdmin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name: driver.full_name, role: 'driver' },
  })
  if (error) return res.status(400).json({ error: error.message })

  const userId = created.user!.id
  // The handle_new_user trigger creates the profile; ensure role + link the driver record.
  await supabaseAdmin.from('profiles').upsert({ id: userId, role: 'driver', full_name: driver.full_name })
  await supabaseAdmin.from('drivers').update({ profile_id: userId, email }).eq('id', driver.id)

  res.status(201).json({ data: { email, password } })
})
