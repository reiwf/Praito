import { z } from 'zod'
import {
  AssignmentStatus,
  BookingStatus,
  DriverStatus,
  PricingUnit,
  ServiceType,
  VehicleStatus,
  VehicleType,
} from './enums'

export const UUID = z.string().uuid()
export const ISODate = z.string().datetime({ offset: true })

// ---------- Vehicle ----------
export const VehicleSchema = z.object({
  id: UUID,
  label: z.string().min(1),
  vehicle_type: VehicleType,
  make: z.string().nullable(),
  model: z.string().nullable(),
  year: z.number().int().nullable(),
  plate: z.string().nullable(),
  color: z.string().nullable(),
  capacity_pax: z.number().int().nonnegative(),
  capacity_luggage: z.number().int().nonnegative(),
  photos: z.array(z.string()).default([]),
  status: VehicleStatus,
  notes: z.string().nullable(),
  created_at: ISODate,
  updated_at: ISODate,
})
export type Vehicle = z.infer<typeof VehicleSchema>

export const VehicleInputSchema = VehicleSchema.pick({
  label: true,
  vehicle_type: true,
  make: true,
  model: true,
  year: true,
  plate: true,
  color: true,
  capacity_pax: true,
  capacity_luggage: true,
  photos: true,
  status: true,
  notes: true,
}).partial({
  make: true, model: true, year: true, plate: true, color: true,
  photos: true, status: true, notes: true,
})
export type VehicleInput = z.infer<typeof VehicleInputSchema>

// ---------- Driver ----------
export const DriverSchema = z.object({
  id: UUID,
  profile_id: UUID.nullable(),
  full_name: z.string().min(1),
  email: z.string().email().nullable(),
  phone: z.string().nullable(),
  license_no: z.string().nullable(),
  languages: z.array(z.string()).default([]),
  photo_url: z.string().nullable(),
  bio: z.string().nullable(),
  default_vehicle_id: UUID.nullable(),
  status: DriverStatus,
  created_at: ISODate,
  updated_at: ISODate,
})
export type Driver = z.infer<typeof DriverSchema>

export const DriverInputSchema = DriverSchema.pick({
  full_name: true,
  email: true,
  phone: true,
  license_no: true,
  languages: true,
  photo_url: true,
  bio: true,
  default_vehicle_id: true,
  status: true,
}).partial({
  email: true, phone: true, license_no: true, languages: true,
  photo_url: true, bio: true, default_vehicle_id: true, status: true,
})
export type DriverInput = z.infer<typeof DriverInputSchema>

// ---------- Service ----------
export const ItineraryStopSchema = z.object({
  time: z.string(),
  title: z.string(),
  description: z.string().optional(),
})
export type ItineraryStop = z.infer<typeof ItineraryStopSchema>

export const ServiceSchema = z.object({
  id: UUID,
  slug: z.string().min(1),
  title: z.string().min(1),
  summary: z.string().nullable(),
  description: z.string().nullable(),
  service_type: ServiceType,
  pricing_unit: PricingUnit,
  base_price: z.number().nonnegative(),
  currency: z.string().default('JPY'),
  min_duration: z.number().positive(),
  max_pax: z.number().int().positive(),
  region: z.string().nullable(),
  cover_image: z.string().nullable(),
  gallery: z.array(z.string()).default([]),
  itinerary: z.array(ItineraryStopSchema).nullable(),
  is_published: z.boolean(),
  sort_order: z.number().int(),
  created_at: ISODate,
  updated_at: ISODate,
})
export type Service = z.infer<typeof ServiceSchema>

export const ServiceInputSchema = ServiceSchema.pick({
  slug: true,
  title: true,
  summary: true,
  description: true,
  service_type: true,
  pricing_unit: true,
  base_price: true,
  currency: true,
  min_duration: true,
  max_pax: true,
  region: true,
  cover_image: true,
  gallery: true,
  itinerary: true,
  is_published: true,
  sort_order: true,
}).partial({
  summary: true, description: true, currency: true, region: true,
  cover_image: true, gallery: true, itinerary: true, is_published: true, sort_order: true,
})
export type ServiceInput = z.infer<typeof ServiceInputSchema>

// ---------- Booking ----------
export const BookingSchema = z.object({
  id: UUID,
  booking_ref: z.string(),
  service_id: UUID.nullable(),
  status: BookingStatus,
  assignment_status: AssignmentStatus,
  guest_name: z.string().min(1),
  guest_email: z.string().email(),
  guest_phone: z.string().nullable(),
  pax: z.number().int().positive(),
  luggage: z.number().int().nonnegative(),
  pickup_location: z.string().min(1),
  dropoff_location: z.string().nullable(),
  start_datetime: ISODate,
  duration: z.number().positive(),
  notes: z.string().nullable(),
  assigned_driver_id: UUID.nullable(),
  assigned_vehicle_id: UUID.nullable(),
  quoted_price: z.number().nullable(),
  currency: z.string(),
  access_token: z.string(),
  created_at: ISODate,
  updated_at: ISODate,
})
export type Booking = z.infer<typeof BookingSchema>

/** What a guest submits from the public site to request a booking. */
export const BookingRequestSchema = z.object({
  service_id: UUID,
  guest_name: z.string().min(1),
  guest_email: z.string().email(),
  guest_phone: z.string().optional(),
  pax: z.number().int().positive(),
  luggage: z.number().int().nonnegative().default(0),
  pickup_location: z.string().min(1),
  dropoff_location: z.string().optional(),
  start_datetime: ISODate,
  duration: z.number().positive(),
  notes: z.string().optional(),
})
export type BookingRequest = z.infer<typeof BookingRequestSchema>

export const BookingStatusHistorySchema = z.object({
  id: UUID,
  booking_id: UUID,
  from_status: BookingStatus.nullable(),
  to_status: BookingStatus,
  changed_by: UUID.nullable(),
  note: z.string().nullable(),
  created_at: ISODate,
})
export type BookingStatusHistory = z.infer<typeof BookingStatusHistorySchema>

// ---------- Profile ----------
export const ProfileSchema = z.object({
  id: UUID,
  role: z.enum(['admin', 'driver', 'guest']),
  full_name: z.string().nullable(),
  phone: z.string().nullable(),
  created_at: ISODate,
  updated_at: ISODate,
})
export type Profile = z.infer<typeof ProfileSchema>
