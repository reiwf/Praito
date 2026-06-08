import type { BookingStatus } from '@raito/shared'
import { formatJst } from '../../lib/time'

export interface AdminBooking {
  id: string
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
  assigned_driver_id: string | null
  assigned_vehicle_id: string | null
  quoted_price: number | null
  currency: string
  created_at: string
  service: { title: string; pricing_unit: string } | null
  driver: { full_name: string; phone: string | null } | null
  vehicle: { label: string; plate: string | null } | null
}

export interface HistoryRow {
  id: string
  from_status: BookingStatus | null
  to_status: BookingStatus
  note: string | null
  created_at: string
}

export const STATUS_LABEL: Record<BookingStatus, string> = {
  requested: 'Requested',
  confirmed: 'Confirmed',
  assigned: 'Assigned',
  en_route: 'En route',
  in_progress: 'In progress',
  completed: 'Completed',
  cancelled: 'Cancelled',
}

export function badgeClass(s: BookingStatus) {
  if (s === 'requested') return 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
  if (s === 'completed') return 'bg-surface2 text-muted'
  if (s === 'cancelled') return 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
  return 'bg-accent/15 text-accent-strong'
}

export function fmtDateTime(dt: string) {
  return formatJst(dt)
}
