'use server'

const BACKEND_URL = process.env.BACKEND_URL ?? 'http://localhost:3001'

export interface SubmitBookingInput {
  service_id: string
  guest_name: string
  guest_email: string
  guest_phone?: string
  pax: number
  luggage: number
  pickup_location: string
  dropoff_location?: string
  start_datetime: string
  duration: number
  notes?: string
}

export type SubmitResult = { ok: true; token: string } | { ok: false; error: string }

export async function submitBooking(input: SubmitBookingInput): Promise<SubmitResult> {
  try {
    const res = await fetch(`${BACKEND_URL}/api/public/bookings`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    })
    const body = await res.json().catch(() => ({}))
    if (!res.ok) return { ok: false, error: body.error ?? 'Could not submit booking' }
    return { ok: true, token: body.data.access_token }
  } catch {
    return { ok: false, error: 'Network error — please try again' }
  }
}
