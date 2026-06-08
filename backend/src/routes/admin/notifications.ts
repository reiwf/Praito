import { Router } from 'express'
import { supabaseAdmin } from '../../lib/supabase.js'

// Admin in-app notifications. Mounted at /api/admin/notifications.
export const notificationsRouter = Router()

notificationsRouter.get('/', async (_req, res) => {
  const { data, error } = await supabaseAdmin
    .from('notifications')
    .select('*')
    .eq('audience', 'admin')
    .order('created_at', { ascending: false })
    .limit(50)
  if (error) return res.status(500).json({ error: error.message })
  res.json({ data, unread: (data ?? []).filter((n) => !n.read_at).length })
})

notificationsRouter.post('/read', async (_req, res) => {
  const { error } = await supabaseAdmin
    .from('notifications')
    .update({ read_at: new Date().toISOString() })
    .eq('audience', 'admin')
    .is('read_at', null)
  if (error) return res.status(500).json({ error: error.message })
  res.json({ data: { ok: true } })
})
