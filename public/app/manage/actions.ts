'use server'

const BACKEND_URL = process.env.BACKEND_URL ?? 'http://localhost:3001'

export interface BookingSummary {
  booking_ref: string
  status: string
  start_datetime: string
  token: string
  service_title: string
}

export type LookupResult = { ok: true; bookings: BookingSummary[] } | { ok: false; error: string }

export async function lookupBookings(email: string): Promise<LookupResult> {
  try {
    const res = await fetch(`${BACKEND_URL}/api/public/bookings/lookup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email }),
    })
    const body = await res.json().catch(() => ({}))
    if (!res.ok) return { ok: false, error: body.error ?? 'Lookup failed' }

    const bookings: BookingSummary[] = (body.data ?? []).map((b: Record<string, unknown>) => {
      const rel = b.service
      const service = (Array.isArray(rel) ? rel[0] : rel) as { title?: string } | null
      return {
        booking_ref: b.booking_ref as string,
        status: b.status as string,
        start_datetime: b.start_datetime as string,
        token: b.access_token as string,
        service_title: service?.title ?? 'Private driver',
      }
    })
    return { ok: true, bookings }
  } catch {
    return { ok: false, error: 'Network error — please try again' }
  }
}
