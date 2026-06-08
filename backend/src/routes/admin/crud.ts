import { Router } from 'express'
import type { AnyZodObject } from 'zod'
import { supabaseAdmin } from '../../lib/supabase.js'

/**
 * Generic admin CRUD router for a table backed by a Zod input schema.
 * All routes assume `requireAuth(['admin'])` is applied where mounted.
 */
export function crudRouter(
  table: string,
  inputSchema: AnyZodObject,
  opts: { orderBy?: string; ascending?: boolean } = {},
) {
  const router = Router()
  const orderBy = opts.orderBy ?? 'created_at'
  const ascending = opts.ascending ?? false

  router.get('/', async (_req, res) => {
    const { data, error } = await supabaseAdmin.from(table).select('*').order(orderBy, { ascending })
    if (error) return res.status(500).json({ error: error.message })
    res.json({ data })
  })

  router.get('/:id', async (req, res) => {
    const { data, error } = await supabaseAdmin.from(table).select('*').eq('id', req.params.id).single()
    if (error) return res.status(404).json({ error: 'Not found' })
    res.json({ data })
  })

  router.post('/', async (req, res) => {
    const parsed = inputSchema.safeParse(req.body)
    if (!parsed.success) {
      return res.status(400).json({ error: 'Invalid input', details: parsed.error.flatten() })
    }
    const { data, error } = await supabaseAdmin.from(table).insert(parsed.data).select('*').single()
    if (error) return res.status(400).json({ error: error.message })
    res.status(201).json({ data })
  })

  router.patch('/:id', async (req, res) => {
    const parsed = inputSchema.partial().safeParse(req.body)
    if (!parsed.success) {
      return res.status(400).json({ error: 'Invalid input', details: parsed.error.flatten() })
    }
    const { data, error } = await supabaseAdmin
      .from(table)
      .update(parsed.data)
      .eq('id', req.params.id)
      .select('*')
      .single()
    if (error) return res.status(400).json({ error: error.message })
    res.json({ data })
  })

  router.delete('/:id', async (req, res) => {
    const { error } = await supabaseAdmin.from(table).delete().eq('id', req.params.id)
    if (error) return res.status(400).json({ error: error.message })
    res.status(204).end()
  })

  return router
}
