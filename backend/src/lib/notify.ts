import { env } from './env.js'
import { emailLayout, emailRow, sendEmail, whenJst } from './email.js'
import { supabaseAdmin } from './supabase.js'

// Each event both (a) persists an in-app notification row and (b) sends an email.
// In-app rows are always written; emails are no-ops without RESEND_API_KEY / a recipient.

interface BookingInfo {
  id: string
  bookingRef: string
  guestName: string
  serviceTitle: string
  startDatetime: string
  pickup: string
}

async function createNotification(row: {
  audience: 'admin' | 'driver'
  driverId?: string | null
  bookingId?: string | null
  type: string
  title: string
  body: string
}) {
  const { error } = await supabaseAdmin.from('notifications').insert({
    audience: row.audience,
    driver_id: row.driverId ?? null,
    booking_id: row.bookingId ?? null,
    type: row.type,
    title: row.title,
    body: row.body,
  })
  if (error) console.error('Failed to write notification', error.message)
}

function bookingEmail(intro: string, b: BookingInfo, ctaUrl: string, ctaLabel: string) {
  return emailLayout(
    intro,
    `<p style="font-size:14px;color:#374151">${intro}</p>
     <table style="width:100%;border-collapse:collapse;margin:16px 0">
       ${emailRow('Booking', b.bookingRef)}
       ${emailRow('Guest', b.guestName)}
       ${emailRow('Service', b.serviceTitle)}
       ${emailRow('Date', whenJst(b.startDatetime))}
       ${emailRow('Pickup', b.pickup)}
     </table>
     <a href="${ctaUrl}" style="display:inline-block;background:#1f6feb;color:#fff;text-decoration:none;padding:10px 18px;border-radius:10px;font-size:14px;font-weight:600">${ctaLabel}</a>`,
  )
}

// ---- Admin events ----

export async function notifyAdminNewRequest(b: BookingInfo) {
  const title = `New booking request — ${b.bookingRef}`
  const body = `${b.guestName} · ${b.serviceTitle} · ${whenJst(b.startDatetime)}`
  await createNotification({ audience: 'admin', bookingId: b.id, type: 'new_request', title, body })
  await sendEmail(env.ADMIN_NOTIFY_EMAIL, title, bookingEmail('A new booking request just came in.', b, `${env.CONSOLE_URL}/bookings`, 'Open bookings'), b.bookingRef)
}

export async function notifyAdminBookingChanged(b: BookingInfo, kind: 'modified' | 'cancelled' | 'declined') {
  const label =
    kind === 'modified' ? 'modified by the guest' : kind === 'cancelled' ? 'cancelled by the guest' : 'declined by the driver'
  const title = `Booking ${kind} — ${b.bookingRef}`
  const body = `${b.guestName}'s booking was ${label}.`
  await createNotification({ audience: 'admin', bookingId: b.id, type: `booking_${kind}`, title, body })
  await sendEmail(env.ADMIN_NOTIFY_EMAIL, title, bookingEmail(`A booking was ${label}.`, b, `${env.CONSOLE_URL}/bookings`, 'Open bookings'), b.bookingRef)
}

// ---- Driver events ----

export async function notifyDriverOffered(driver: { id: string; email?: string | null }, b: BookingInfo) {
  const title = `New trip offered — ${b.bookingRef}`
  const body = `${b.serviceTitle} · ${whenJst(b.startDatetime)} · ${b.pickup}`
  await createNotification({ audience: 'driver', driverId: driver.id, bookingId: b.id, type: 'trip_offered', title, body })
  if (driver.email) {
    await sendEmail(driver.email, title, bookingEmail('You have a new trip to accept.', b, `${env.CONSOLE_URL}/driver`, 'Open driver app'), b.bookingRef)
  }
}

// ---- Guest events (email only — guests have no account) ----

export async function notifyGuestCancelled(d: { guestName: string; guestEmail: string; bookingRef: string }) {
  const html = emailLayout(
    'Booking cancelled',
    `<p style="font-size:14px;color:#374151">Hi ${d.guestName}, your booking <strong>${d.bookingRef}</strong> has been cancelled. We hope to see you again.</p>`,
  )
  await sendEmail(d.guestEmail, `Cancelled — ${d.bookingRef}`, html, d.bookingRef)
}
