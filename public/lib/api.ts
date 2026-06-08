import type { BookingStatus, Service } from '@raito/shared'

const BACKEND_URL = process.env.BACKEND_URL ?? 'http://localhost:3001'

export async function getServices(): Promise<Service[]> {
  try {
    const res = await fetch(`${BACKEND_URL}/api/public/services`, { cache: 'no-store' })
    if (!res.ok) return []
    const body = await res.json()
    return body.data ?? []
  } catch {
    return []
  }
}

export async function getService(slug: string): Promise<Service | null> {
  try {
    const res = await fetch(`${BACKEND_URL}/api/public/services/${slug}`, { cache: 'no-store' })
    if (!res.ok) return null
    const body = await res.json()
    return body.data ?? null
  } catch {
    return null
  }
}

export interface BookingView {
  booking_ref: string
  status: BookingStatus
  assignment_status: string
  guest_name: string
  guest_email: string
  guest_phone: string | null
  pax: number
  luggage: number
  pickup_location: string
  dropoff_location: string | null
  start_datetime: string
  duration: number
  notes: string | null
  quoted_price: number | null
  currency: string
  service: { title: string; service_type: string; pricing_unit: string } | null
  driver: { full_name: string; photo_url: string | null; languages: string[] } | null
  vehicle: { label: string; vehicle_type: string; plate: string | null; color: string | null } | null
}

export async function getBooking(token: string): Promise<BookingView | null> {
  try {
    const res = await fetch(`${BACKEND_URL}/api/public/bookings/${token}`, { cache: 'no-store' })
    if (!res.ok) return null
    const body = await res.json()
    return body.data ?? null
  } catch {
    return null
  }
}
