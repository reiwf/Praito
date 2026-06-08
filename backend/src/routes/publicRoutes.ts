import { Router } from 'express'
import { z } from 'zod'
import { BookingRequestSchema } from '@raito/shared'
import { env } from '../lib/env.js'
import { sendBookingReceived } from '../lib/email.js'
import { linkGuestAccount } from '../lib/guestAccount.js'
import { notifyAdminBookingChanged, notifyAdminNewRequest, notifyGuestCancelled } from '../lib/notify.js'
import { supabaseAdmin } from '../lib/supabase.js'

// Public (no-auth) endpoints consumed by the guest site.
export const publicRoutes = Router()

function unwrap<T>(rel: unknown): T | null {
  if (Array.isArray(rel)) return (rel[0] ?? null) as T | null
  return (rel ?? null) as T | null
}

// List published services
publicRoutes.get('/services', async (_req, res) => {
  const { data, error } = await supabaseAdmin
    .from('services')
    .select('*')
    .eq('is_published', true)
    .order('sort_order', { ascending: true })
  if (error) return res.status(500).json({ error: error.message })
  res.json({ data })
})

// Single published service by slug
publicRoutes.get('/services/:slug', async (req, res) => {
  const { data, error } = await supabaseAdmin
    .from('services')
    .select('*')
    .eq('slug', req.params.slug)
    .eq('is_published', true)
    .single()
  if (error) return res.status(404).json({ error: 'Service not found' })
  res.json({ data })
})

// Create a booking request
publicRoutes.post('/bookings', async (req, res) => {
  const parsed = BookingRequestSchema.safeParse(req.body)
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid booking', details: parsed.error.flatten() })
  }
  if (new Date(parsed.data.start_datetime).getTime() < Date.now() - 3600_000) {
    return res.status(400).json({ error: 'Pickup time must be in the future' })
  }
  const { data, error } = await supabaseAdmin
    .from('bookings')
    .insert(parsed.data)
    .select('id, booking_ref, access_token, status, guest_name, guest_email, pax, pickup_location, start_datetime, service:services(title)')
    .single()
  if (error) return res.status(500).json({ error: error.message })

  // Record the initial status in the audit trail.
  await supabaseAdmin
    .from('booking_status_history')
    .insert({ booking_id: data.id, to_status: 'requested', note: 'Guest submitted request' })

  // Fire-and-forget the confirmation email.
  // The embedded to-one relation is an object at runtime; types infer it loosely.
  const rel = data.service as unknown
  const service = (Array.isArray(rel) ? rel[0] : rel) as { title: string } | null
  void sendBookingReceived({
    guestName: data.guest_name,
    guestEmail: data.guest_email,
    bookingRef: data.booking_ref,
    serviceTitle: service?.title ?? 'Private driver',
    startDatetime: data.start_datetime,
    pickup: data.pickup_location,
    pax: data.pax,
    statusUrl: `${env.PUBLIC_SITE_URL}/booking/${data.access_token}`,
  })

  // Alert the admin (in-app + email).
  void notifyAdminNewRequest({
    id: data.id,
    bookingRef: data.booking_ref,
    guestName: data.guest_name,
    serviceTitle: service?.title ?? 'Private driver',
    startDatetime: data.start_datetime,
    pickup: data.pickup_location,
  })

  // Silently ensure a guest account exists and link this booking to it.
  void linkGuestAccount({ bookingId: data.id, email: data.guest_email, fullName: data.guest_name })

  res.status(201).json({
    data: { booking_ref: data.booking_ref, access_token: data.access_token, status: data.status },
  })
})

// Look up all bookings for an email (the "I lost my link" path).
// NOTE: email-only is convenient but not a strong check — see docs/GUARDRAILS.md
// (consider a magic-link upgrade before production).
publicRoutes.post('/bookings/lookup', async (req, res) => {
  const email = String(req.body.email ?? '').trim().toLowerCase()
  if (!email) return res.status(400).json({ error: 'Email is required' })

  const { data, error } = await supabaseAdmin
    .from('bookings')
    .select('booking_ref, status, start_datetime, access_token, service:services(title)')
    .ilike('guest_email', email)
    .order('start_datetime', { ascending: false })
  if (error) return res.status(500).json({ error: error.message })
  res.json({ data: data ?? [] })
})

// Guest views their booking by access token.
// Driver/vehicle are surfaced once assigned (driver phone is intentionally omitted —
// guest↔driver contact will come via the future communication feature).
publicRoutes.get('/bookings/:token', async (req, res) => {
  const { data, error } = await supabaseAdmin
    .from('bookings')
    .select(
      'booking_ref, status, assignment_status, guest_name, guest_email, guest_phone, pax, luggage, pickup_location, dropoff_location, start_datetime, duration, notes, quoted_price, currency, service:services(title, service_type, pricing_unit), driver:drivers(full_name, photo_url, languages), vehicle:vehicles(label, vehicle_type, plate, color)',
    )
    .eq('access_token', req.params.token)
    .single()
  if (error) return res.status(404).json({ error: 'Booking not found' })
  res.json({ data })
})

// Guest edits their booking. Editable any time except while in progress / done.
// Editing a booking that's past 'requested' re-pends it for admin re-confirmation.
const GuestEditSchema = z.object({
  guest_name: z.string().min(1).optional(),
  guest_phone: z.string().nullable().optional(),
  pax: z.number().int().positive().optional(),
  luggage: z.number().int().nonnegative().optional(),
  pickup_location: z.string().min(1).optional(),
  dropoff_location: z.string().nullable().optional(),
  start_datetime: z.string().datetime({ offset: true }).optional(),
  duration: z.number().positive().optional(),
  notes: z.string().nullable().optional(),
})
publicRoutes.patch('/bookings/:token', async (req, res) => {
  const parsed = GuestEditSchema.safeParse(req.body)
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid changes', details: parsed.error.flatten() })
  }
  const { data: cur } = await supabaseAdmin
    .from('bookings')
    .select('id, status, start_datetime, booking_ref, guest_name, pickup_location, service:services(title)')
    .eq('access_token', req.params.token)
    .single()
  if (!cur) return res.status(404).json({ error: 'Booking not found' })
  if (['in_progress', 'completed', 'cancelled'].includes(cur.status)) {
    return res.status(400).json({ error: 'This booking can no longer be changed online — please contact us.' })
  }
  // Reject a past pickup time only when the guest actually changed it (the form always
  // resends start_datetime, so a notes-only edit of a past-but-active booking shouldn't fail).
  if (parsed.data.start_datetime) {
    const next = new Date(parsed.data.start_datetime).getTime()
    const changed = next !== new Date(cur.start_datetime).getTime()
    if (changed && next < Date.now() - 3600_000) {
      return res.status(400).json({ error: 'Pickup time must be in the future' })
    }
  }

  const update: Record<string, unknown> = { ...parsed.data }
  const repend = cur.status !== 'requested'
  if (repend) {
    update.status = 'requested'
    update.assignment_status = 'unassigned'
    update.assigned_driver_id = null
    update.assigned_vehicle_id = null
    update.quoted_price = null
  }

  const { error } = await supabaseAdmin.from('bookings').update(update).eq('id', cur.id)
  if (error) return res.status(400).json({ error: error.message })

  await supabaseAdmin.from('booking_status_history').insert({
    booking_id: cur.id,
    from_status: cur.status,
    to_status: repend ? 'requested' : cur.status,
    note: repend ? 'Guest modified booking — needs re-confirmation' : 'Guest modified booking',
  })

  void notifyAdminBookingChanged(
    {
      id: cur.id,
      bookingRef: cur.booking_ref,
      guestName: parsed.data.guest_name ?? cur.guest_name,
      serviceTitle: unwrap<{ title: string }>(cur.service)?.title ?? 'Private driver',
      startDatetime: parsed.data.start_datetime ?? cur.start_datetime,
      pickup: parsed.data.pickup_location ?? cur.pickup_location,
    },
    'modified',
  )
  res.json({ data: { ok: true, repended: repend } })
})

// Guest cancels their booking — only while still 'requested' (pre-confirmation).
publicRoutes.post('/bookings/:token/cancel', async (req, res) => {
  const { data: cur } = await supabaseAdmin
    .from('bookings')
    .select('id, status, booking_ref, guest_name, guest_email, start_datetime, pickup_location, service:services(title)')
    .eq('access_token', req.params.token)
    .single()
  if (!cur) return res.status(404).json({ error: 'Booking not found' })
  if (cur.status !== 'requested') {
    return res.status(400).json({ error: 'This booking is already confirmed — please contact us to cancel.' })
  }
  const { error } = await supabaseAdmin
    .from('bookings')
    .update({ status: 'cancelled' })
    .eq('id', cur.id)
  if (error) return res.status(400).json({ error: error.message })

  await supabaseAdmin.from('booking_status_history').insert({
    booking_id: cur.id,
    from_status: 'requested',
    to_status: 'cancelled',
    note: 'Cancelled by guest',
  })

  const info = {
    id: cur.id,
    bookingRef: cur.booking_ref,
    guestName: cur.guest_name,
    serviceTitle: unwrap<{ title: string }>(cur.service)?.title ?? 'Private driver',
    startDatetime: cur.start_datetime,
    pickup: cur.pickup_location,
  }
  void notifyAdminBookingChanged(info, 'cancelled')
  void notifyGuestCancelled({ guestName: cur.guest_name, guestEmail: cur.guest_email, bookingRef: cur.booking_ref })

  res.json({ data: { ok: true } })
})
