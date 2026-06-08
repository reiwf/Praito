import { Router } from 'express'
import { DriverInputSchema, ServiceInputSchema, VehicleInputSchema } from '@raito/shared'
import { bookingsRouter } from './bookings.js'
import { crudRouter } from './crud.js'
import { driverActionsRouter } from './drivers.js'
import { notificationsRouter } from './notifications.js'
import { uploadRouter } from './upload.js'

// Mounted under `/api/admin` with requireAuth(['admin']).
export const adminRouter = Router()

adminRouter.use('/vehicles', crudRouter('vehicles', VehicleInputSchema))
// Driver-specific actions first; the generic CRUD router handles the rest.
adminRouter.use('/drivers', driverActionsRouter)
adminRouter.use('/drivers', crudRouter('drivers', DriverInputSchema))
adminRouter.use('/services', crudRouter('services', ServiceInputSchema, {
  orderBy: 'sort_order',
  ascending: true,
}))
adminRouter.use('/bookings', bookingsRouter)
adminRouter.use('/notifications', notificationsRouter)
adminRouter.use('/upload', uploadRouter)
