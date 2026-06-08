import { z } from 'zod'

export const UserRole = z.enum(['admin', 'driver', 'guest'])
export type UserRole = z.infer<typeof UserRole>

export const DriverStatus = z.enum(['pending', 'active', 'inactive'])
export type DriverStatus = z.infer<typeof DriverStatus>

export const VehicleStatus = z.enum(['active', 'inactive'])
export type VehicleStatus = z.infer<typeof VehicleStatus>

export const VehicleType = z.enum(['sedan', 'suv', 'van', 'minibus', 'luxury'])
export type VehicleType = z.infer<typeof VehicleType>

export const ServiceType = z.enum(['hourly', 'tour'])
export type ServiceType = z.infer<typeof ServiceType>

export const PricingUnit = z.enum(['per_hour', 'per_day', 'fixed'])
export type PricingUnit = z.infer<typeof PricingUnit>

export const BookingStatus = z.enum([
  'requested',
  'confirmed',
  'assigned',
  'en_route',
  'in_progress',
  'completed',
  'cancelled',
])
export type BookingStatus = z.infer<typeof BookingStatus>

export const AssignmentStatus = z.enum(['unassigned', 'offered', 'accepted', 'declined'])
export type AssignmentStatus = z.infer<typeof AssignmentStatus>

/** Valid forward transitions for the booking status pipeline. */
export const BOOKING_TRANSITIONS: Record<BookingStatus, BookingStatus[]> = {
  requested: ['confirmed', 'cancelled'],
  confirmed: ['assigned', 'cancelled'],
  assigned: ['en_route', 'cancelled'],
  en_route: ['in_progress', 'cancelled'],
  in_progress: ['completed', 'cancelled'],
  completed: [],
  cancelled: [],
}
