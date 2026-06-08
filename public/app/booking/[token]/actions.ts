'use server'

import { revalidatePath } from 'next/cache'

const BACKEND_URL = process.env.BACKEND_URL ?? 'http://localhost:3001'

export type ActionResult = { ok: true; repended?: boolean } | { ok: false; error: string }

export interface GuestEditInput {
  guest_name?: string
  guest_phone?: string | null
  pax?: number
  luggage?: number
  pickup_location?: string
  dropoff_location?: string | null
  start_datetime?: string
  duration?: number
  notes?: string | null
}

export async function updateBooking(token: string, input: GuestEditInput): Promise<ActionResult> {
  try {
    const res = await fetch(`${BACKEND_URL}/api/public/bookings/${token}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    })
    const body = await res.json().catch(() => ({}))
    if (!res.ok) return { ok: false, error: body.error ?? 'Could not save changes' }
    revalidatePath(`/booking/${token}`)
    return { ok: true, repended: body.data?.repended }
  } catch {
    return { ok: false, error: 'Network error — please try again' }
  }
}

export async function cancelBooking(token: string): Promise<ActionResult> {
  try {
    const res = await fetch(`${BACKEND_URL}/api/public/bookings/${token}/cancel`, { method: 'POST' })
    const body = await res.json().catch(() => ({}))
    if (!res.ok) return { ok: false, error: body.error ?? 'Could not cancel' }
    revalidatePath(`/booking/${token}`)
    return { ok: true }
  } catch {
    return { ok: false, error: 'Network error — please try again' }
  }
}
