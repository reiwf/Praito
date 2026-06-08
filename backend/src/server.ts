import cors from 'cors'
import express from 'express'
import helmet from 'helmet'
import { env } from './lib/env.js'
import { requireAuth, type AuthedRequest } from './middleware/auth.js'
import { adminRouter } from './routes/admin/index.js'
import { driverRoutes } from './routes/driverRoutes.js'
import { publicRoutes } from './routes/publicRoutes.js'

const app = express()

app.use(helmet())
app.use(
  cors({
    origin: (origin, cb) => {
      if (!origin || env.CORS_ORIGINS.includes(origin)) return cb(null, true)
      cb(new Error(`Origin not allowed: ${origin}`))
    },
    credentials: true,
  }),
)
app.use(express.json({ limit: '5mb' }))

// Health
app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'raito-backend', env: env.NODE_ENV })
})

// Public guest endpoints
app.use('/api/public', publicRoutes)

// Authenticated identity check — confirms the full auth chain works.
app.get('/api/me', requireAuth(), (req: AuthedRequest, res) => {
  res.json({ data: req.user })
})

// Admin CRUD: vehicles, drivers, services, bookings, upload.
app.use('/api/admin', requireAuth(['admin']), adminRouter)

// Driver app: assigned trips, accept/decline, status updates.
app.use('/api/driver', requireAuth(['driver', 'admin']), driverRoutes)

app.listen(env.PORT, () => {
  console.log(`Raito backend listening on http://localhost:${env.PORT}`)
})
