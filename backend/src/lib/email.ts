import { Resend } from 'resend'
import { env } from './env.js'

const resend = env.RESEND_API_KEY ? new Resend(env.RESEND_API_KEY) : null

/** Format an instant in Japan time, e.g. "3 Jun 2026, 08:00 JST". */
export function whenJst(iso: string) {
  const s = new Date(iso).toLocaleString('en-GB', {
    timeZone: 'Asia/Tokyo',
    dateStyle: 'medium',
    timeStyle: 'short',
  })
  return `${s} JST`
}

export function emailLayout(title: string, body: string) {
  return `<!doctype html><html><body style="margin:0;background:#f6f7f9;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;color:#1a1a1a">
    <div style="max-width:520px;margin:0 auto;padding:32px 16px">
      <div style="background:#fff;border:1px solid #eef0f3;border-radius:16px;padding:32px">
        <h1 style="margin:0 0 4px;font-size:20px;color:#1f6feb">Raito</h1>
        <h2 style="margin:0 0 16px;font-size:16px;font-weight:600">${title}</h2>
        ${body}
      </div>
      <p style="text-align:center;color:#9aa0a6;font-size:12px;margin-top:16px">Raito · private driver &amp; vehicle</p>
    </div>
  </body></html>`
}

export function emailRow(label: string, value: string) {
  return `<tr><td style="padding:6px 0;color:#6b7280;font-size:13px">${label}</td>
    <td style="padding:6px 0;text-align:right;font-weight:600;font-size:13px">${value}</td></tr>`
}

export interface BookingEmailData {
  guestName: string
  guestEmail: string
  bookingRef: string
  serviceTitle: string
  startDatetime: string
  pickup: string
  pax: number
  statusUrl: string
}

/** Sends the "we received your request" email to the guest. No-op if RESEND_API_KEY is unset. */
export async function sendBookingReceived(data: BookingEmailData) {
  const when = whenJst(data.startDatetime)
  const body = `
    <p style="font-size:14px;color:#374151">Hi ${data.guestName}, thanks for your request — we'll confirm your driver shortly.</p>
    <table style="width:100%;border-collapse:collapse;margin:16px 0">
      ${emailRow('Booking', data.bookingRef)}
      ${emailRow('Service', data.serviceTitle)}
      ${emailRow('Date', when)}
      ${emailRow('Pickup', data.pickup)}
      ${emailRow('Guests', String(data.pax))}
    </table>
    <a href="${data.statusUrl}" style="display:inline-block;background:#1f6feb;color:#fff;text-decoration:none;padding:10px 18px;border-radius:10px;font-size:14px;font-weight:600">View booking status</a>`

  await sendEmail(data.guestEmail, `Request received — ${data.bookingRef}`, emailLayout('Request received', body), data.bookingRef)
}

export interface BookingConfirmedData {
  guestName: string
  guestEmail: string
  bookingRef: string
  serviceTitle: string
  startDatetime: string
  pickup: string
  driverName?: string | null
  vehicleLabel?: string | null
  quotedPrice?: number | null
  currency: string
  statusUrl: string
}

/** Sends the "your booking is confirmed" email to the guest. No-op if RESEND_API_KEY is unset. */
export async function sendBookingConfirmed(data: BookingConfirmedData) {
  const when = whenJst(data.startDatetime)
  const body = `
    <p style="font-size:14px;color:#374151">Good news, ${data.guestName} — your private driver is confirmed.</p>
    <table style="width:100%;border-collapse:collapse;margin:16px 0">
      ${emailRow('Booking', data.bookingRef)}
      ${emailRow('Service', data.serviceTitle)}
      ${emailRow('Date', when)}
      ${emailRow('Pickup', data.pickup)}
      ${data.driverName ? emailRow('Driver', data.driverName) : ''}
      ${data.vehicleLabel ? emailRow('Vehicle', data.vehicleLabel) : ''}
      ${data.quotedPrice != null ? emailRow('Price', `${data.currency} ${data.quotedPrice.toLocaleString()}`) : ''}
    </table>
    <a href="${data.statusUrl}" style="display:inline-block;background:#1f6feb;color:#fff;text-decoration:none;padding:10px 18px;border-radius:10px;font-size:14px;font-weight:600">View booking</a>`

  await sendEmail(data.guestEmail, `Confirmed — ${data.bookingRef}`, emailLayout('Booking confirmed', body), data.bookingRef)
}

/** Low-level send. No-op (logs) if RESEND_API_KEY is unset. */
export async function sendEmail(to: string, subject: string, html: string, ref = '') {
  if (!to) return
  if (!resend) {
    console.log(`[email skipped — no RESEND_API_KEY] "${subject}" → ${to}`)
    return
  }
  try {
    await resend.emails.send({ from: env.EMAIL_FROM, to, subject, html })
  } catch (e) {
    console.error(`Failed to send email${ref ? ` for ${ref}` : ''}`, e)
  }
}
