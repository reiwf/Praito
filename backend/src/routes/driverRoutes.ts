import { Router } from 'express'
import { BOOKING_TRANSITIONS, BookingStatus } from '@raito/shared'
import { z } from 'zod'
import { notifyAdminBookingChanged } from '../lib/notify.js'
import { supabaseAdmin } from '../lib/supabase.js'
import type { AuthedRequest } from '../middleware/auth.js'

function unwrap<T>(rel: unknown): T | null {
  if (Array.isArray(rel)) return (rel[0] ?? null) as T | null
  return (rel ?? null) as T | null
}

// Mounted under `/api/driver` with requireAuth(['driver', 'admin']).
// Everything is scoped to the driver record linked to the logged-in user.
export const driverRoutes = Router()

const SELECT = '*, service:services(title, service_type, pricing_unit), vehicle:vehicles(label, plate)'

// Statuses a driver is allowed to set (the rest are admin/guest driven).
const DRIVER_STATUSES: BookingStatus[] = ['en_route', 'in_progress', 'completed']

async function driverForUser(userId: string) {
  const { data } = await supabaseAdmin.from('drivers').select('*').eq('profile_id', userId).single()
  return data
}

driverRoutes.get('/me', async (req: AuthedRequest, res) => {
  const driver = await driverForUser(req.user!.id)
  res.json({ data: driver ?? null })
})

driverRoutes.get('/notifications', async (req: AuthedRequest, res) => {
  const driver = await driverForUser(req.user!.id)
  if (!driver) return res.json({ data: [], unread: 0 })
  const { data, error } = await supabaseAdmin
    .from('notifications')
    .select('*')
    .eq('audience', 'driver')
    .eq('driver_id', driver.id)
    .order('created_at', { ascending: false })
    .limit(50)
  if (error) return res.status(500).json({ error: error.message })
  res.json({ data, unread: (data ?? []).filter((n) => !n.read_at).length })
})

driverRoutes.post('/notifications/read', async (req: AuthedRequest, res) => {
  const driver = await driverForUser(req.user!.id)
  if (!driver) return res.json({ data: { ok: true } })
  const { error } = await supabaseAdmin
    .from('notifications')
    .update({ read_at: new Date().toISOString() })
    .eq('audience', 'driver')
    .eq('driver_id', driver.id)
    .is('read_at', null)
  if (error) return res.status(500).json({ error: error.message })
  res.json({ data: { ok: true } })
})

driverRoutes.get('/bookings', async (req: AuthedRequest, res) => {
  const driver = await driverForUser(req.user!.id)
  if (!driver) return res.json({ data: [] })
  const { data, error } = await supabaseAdmin
    .from('bookings')
    .select(SELECT)
    .eq('assigned_driver_id', driver.id)
    .neq('status', 'cancelled')
    .order('start_datetime', { ascending: true })
  if (error) return res.status(500).json({ error: error.message })
  res.json({ data })
})

// Helper: load a booking and assert it belongs to the requesting driver.
async function ownedBooking(userId: string, bookingId: string) {
  const driver = await driverForUser(userId)
  if (!driver) return { error: 'No driver profile linked to your account' as const }
  const { data: booking } = await supabaseAdmin
    .from('bookings')
    .select('id, status, assigned_driver_id, assignment_status')
    .eq('id', bookingId)
    .single()
  if (!booking || booking.assigned_driver_id !== driver.id) return { error: 'Booking not found' as const }
  return { driver, booking }
}

driverRoutes.post('/bookings/:id/accept', async (req: AuthedRequest, res) => {
  const r = await ownedBooking(req.user!.id, req.params.id)
  if ('error' in r) return res.status(403).json({ error: r.error })
  const { booking } = r
  const toStatus = booking.status === 'confirmed' ? 'assigned' : booking.status

  const { data, error } = await supabaseAdmin
    .from('bookings')
    .update({ assignment_status: 'accepted', status: toStatus })
    .eq('id', booking.id)
    .select(SELECT)
    .single()
  if (error) return res.status(400).json({ error: error.message })

  if (toStatus !== booking.status) {
    await supabaseAdmin.from('booking_status_history').insert({
      booking_id: booking.id,
      from_status: booking.status,
      to_status: toStatus,
      changed_by: req.user!.id,
      note: 'Driver accepted',
    })
  }
  res.json({ data })
})

driverRoutes.post('/bookings/:id/decline', async (req: AuthedRequest, res) => {
  const r = await ownedBooking(req.user!.id, req.params.id)
  if ('error' in r) return res.status(403).json({ error: r.error })
  const { booking } = r

  // Release the booking back to the admin for reassignment.
  const { data, error } = await supabaseAdmin
    .from('bookings')
    .update({ assignment_status: 'declined', assigned_driver_id: null })
    .eq('id', booking.id)
    .select(SELECT)
    .single()
  if (error) return res.status(400).json({ error: error.message })

  await supabaseAdmin.from('booking_status_history').insert({
    booking_id: booking.id,
    from_status: booking.status,
    to_status: booking.status,
    changed_by: req.user!.id,
    note: 'Driver declined',
  })

  // Alert the admin that the trip is unassigned again (in-app + email).
  void notifyAdminBookingChanged(
    {
      id: data.id,
      bookingRef: data.booking_ref,
      guestName: data.guest_name,
      serviceTitle: unwrap<{ title: string }>(data.service)?.title ?? 'Private driver',
      startDatetime: data.start_datetime,
      pickup: data.pickup_location,
    },
    'declined',
  )
  res.json({ data })
})

const StatusSchema = z.object({ to_status: BookingStatus })
driverRoutes.post('/bookings/:id/status', async (req: AuthedRequest, res) => {
  const parsed = StatusSchema.safeParse(req.body)
  if (!parsed.success) return res.status(400).json({ error: 'Invalid input' })

  const r = await ownedBooking(req.user!.id, req.params.id)
  if ('error' in r) return res.status(403).json({ error: r.error })
  const { booking } = r
  const to = parsed.data.to_status

  if (!DRIVER_STATUSES.includes(to)) {
    return res.status(403).json({ error: 'Drivers cannot set that status' })
  }
  const from = booking.status as keyof typeof BOOKING_TRANSITIONS
  if (!BOOKING_TRANSITIONS[from].includes(to)) {
    return res.status(400).json({ error: `Cannot move from ${from} to ${to}` })
  }

  const { data, error } = await supabaseAdmin
    .from('bookings')
    .update({ status: to })
    .eq('id', booking.id)
    .select(SELECT)
    .single()
  if (error) return res.status(400).json({ error: error.message })

  await supabaseAdmin.from('booking_status_history').insert({
    booking_id: booking.id,
    from_status: from,
    to_status: to,
    changed_by: req.user!.id,
    note: 'Updated by driver',
  })
  res.json({ data })
})
