import { Router } from 'express'
import { BOOKING_TRANSITIONS, BookingStatus } from '@raito/shared'
import { z } from 'zod'
import { env } from '../../lib/env.js'
import { sendBookingConfirmed } from '../../lib/email.js'
import { notifyDriverOffered } from '../../lib/notify.js'
import { supabaseAdmin } from '../../lib/supabase.js'
import type { AuthedRequest } from '../../middleware/auth.js'

export const bookingsRouter = Router()

const SELECT =
  '*, service:services(title, service_type, pricing_unit), driver:drivers(full_name, phone, email), vehicle:vehicles(label, plate)'

// Build the BookingInfo a notification needs from a joined booking row.
function bookingInfo(b: any) {
  const service = unwrap<{ title: string }>(b.service)
  return {
    id: b.id,
    bookingRef: b.booking_ref,
    guestName: b.guest_name,
    serviceTitle: service?.title ?? 'Private driver',
    startDatetime: b.start_datetime,
    pickup: b.pickup_location,
  }
}

function unwrap<T>(rel: unknown): T | null {
  if (Array.isArray(rel)) return (rel[0] ?? null) as T | null
  return (rel ?? null) as T | null
}

// GET /api/admin/bookings?status=requested&from=ISO&to=ISO
bookingsRouter.get('/', async (req, res) => {
  let query = supabaseAdmin.from('bookings').select(SELECT).order('created_at', { ascending: false })
  const { status, from, to } = req.query
  if (typeof status === 'string' && status) query = query.eq('status', status)
  if (typeof from === 'string' && from) query = query.gte('start_datetime', from)
  if (typeof to === 'string' && to) query = query.lte('start_datetime', to)
  const { data, error } = await query
  if (error) return res.status(500).json({ error: error.message })
  res.json({ data })
})

// GET /api/admin/bookings/:id  (with status history)
bookingsRouter.get('/:id', async (req, res) => {
  const { data, error } = await supabaseAdmin.from('bookings').select(SELECT).eq('id', req.params.id).single()
  if (error) return res.status(404).json({ error: 'Not found' })
  const { data: history } = await supabaseAdmin
    .from('booking_status_history')
    .select('*')
    .eq('booking_id', req.params.id)
    .order('created_at', { ascending: true })
  res.json({ data: { ...data, history: history ?? [] } })
})

// PATCH /api/admin/bookings/:id — assignment / quote / notes (no status change)
const AssignSchema = z.object({
  assigned_driver_id: z.string().uuid().nullable().optional(),
  assigned_vehicle_id: z.string().uuid().nullable().optional(),
  quoted_price: z.number().nullable().optional(),
  notes: z.string().nullable().optional(),
})
bookingsRouter.patch('/:id', async (req, res) => {
  const parsed = AssignSchema.safeParse(req.body)
  if (!parsed.success) return res.status(400).json({ error: 'Invalid input', details: parsed.error.flatten() })

  // Capture the prior driver so we only notify on a genuine new assignment.
  const { data: before } = await supabaseAdmin
    .from('bookings')
    .select('assigned_driver_id')
    .eq('id', req.params.id)
    .single()

  const { data, error } = await supabaseAdmin
    .from('bookings')
    .update(parsed.data)
    .eq('id', req.params.id)
    .select(SELECT)
    .single()
  if (error) return res.status(400).json({ error: error.message })

  if (data.assigned_driver_id && data.assigned_driver_id !== before?.assigned_driver_id) {
    const driver = unwrap<{ email: string | null }>(data.driver)
    void notifyDriverOffered({ id: data.assigned_driver_id, email: driver?.email ?? null }, bookingInfo(data))
  }
  res.json({ data })
})

// POST /api/admin/bookings/:id/confirm — assign + quote + status=confirmed + email guest
const ConfirmSchema = z.object({
  assigned_driver_id: z.string().uuid().nullable().optional(),
  assigned_vehicle_id: z.string().uuid().nullable().optional(),
  quoted_price: z.number().nullable().optional(),
  note: z.string().optional(),
})
bookingsRouter.post('/:id/confirm', async (req: AuthedRequest, res) => {
  const parsed = ConfirmSchema.safeParse(req.body)
  if (!parsed.success) return res.status(400).json({ error: 'Invalid input', details: parsed.error.flatten() })

  const { data: current, error: e1 } = await supabaseAdmin
    .from('bookings')
    .select('status')
    .eq('id', req.params.id)
    .single()
  if (e1 || !current) return res.status(404).json({ error: 'Not found' })

  const { data, error } = await supabaseAdmin
    .from('bookings')
    .update({
      assigned_driver_id: parsed.data.assigned_driver_id ?? null,
      assigned_vehicle_id: parsed.data.assigned_vehicle_id ?? null,
      quoted_price: parsed.data.quoted_price ?? null,
      status: 'confirmed',
      // Offered to the driver — they accept/decline from the driver app.
      assignment_status: parsed.data.assigned_driver_id ? 'offered' : 'unassigned',
    })
    .eq('id', req.params.id)
    .select(SELECT)
    .single()
  if (error) return res.status(400).json({ error: error.message })

  await supabaseAdmin.from('booking_status_history').insert({
    booking_id: req.params.id,
    from_status: current.status,
    to_status: 'confirmed',
    changed_by: req.user?.id ?? null,
    note: parsed.data.note ?? 'Confirmed by admin',
  })

  const driver = unwrap<{ full_name: string; email: string | null }>(data.driver)
  const vehicle = unwrap<{ label: string }>(data.vehicle)
  const service = unwrap<{ title: string }>(data.service)
  void sendBookingConfirmed({
    guestName: data.guest_name,
    guestEmail: data.guest_email,
    bookingRef: data.booking_ref,
    serviceTitle: service?.title ?? 'Private driver',
    startDatetime: data.start_datetime,
    pickup: data.pickup_location,
    driverName: driver?.full_name ?? null,
    vehicleLabel: vehicle?.label ?? null,
    quotedPrice: data.quoted_price,
    currency: data.currency,
    statusUrl: `${env.PUBLIC_SITE_URL}/booking/${data.access_token}`,
  })

  // Notify the assigned driver of the new trip offer (in-app + email).
  if (parsed.data.assigned_driver_id) {
    void notifyDriverOffered({ id: parsed.data.assigned_driver_id, email: driver?.email ?? null }, bookingInfo(data))
  }

  res.json({ data })
})

// POST /api/admin/bookings/:id/status — validated pipeline transition
const StatusSchema = z.object({ to_status: BookingStatus, note: z.string().optional() })
bookingsRouter.post('/:id/status', async (req: AuthedRequest, res) => {
  const parsed = StatusSchema.safeParse(req.body)
  if (!parsed.success) return res.status(400).json({ error: 'Invalid input', details: parsed.error.flatten() })

  const { data: current, error: e1 } = await supabaseAdmin
    .from('bookings')
    .select('status')
    .eq('id', req.params.id)
    .single()
  if (e1 || !current) return res.status(404).json({ error: 'Not found' })

  const from = current.status as keyof typeof BOOKING_TRANSITIONS
  if (!BOOKING_TRANSITIONS[from].includes(parsed.data.to_status)) {
    return res.status(400).json({ error: `Cannot move from ${from} to ${parsed.data.to_status}` })
  }

  const { data, error } = await supabaseAdmin
    .from('bookings')
    .update({ status: parsed.data.to_status })
    .eq('id', req.params.id)
    .select(SELECT)
    .single()
  if (error) return res.status(400).json({ error: error.message })

  await supabaseAdmin.from('booking_status_history').insert({
    booking_id: req.params.id,
    from_status: from,
    to_status: parsed.data.to_status,
    changed_by: req.user?.id ?? null,
    note: parsed.data.note ?? null,
  })

  res.json({ data })
})
