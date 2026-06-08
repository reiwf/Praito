import { Router } from 'express'
import multer from 'multer'
import { supabaseAdmin } from '../../lib/supabase.js'

const BUCKET = 'raito-media'
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 8 * 1024 * 1024 },
})

export const uploadRouter = Router()

// POST /api/admin/upload  (multipart: file=<binary>, folder=vehicles|drivers|services)
uploadRouter.post('/', upload.single('file'), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file provided' })

  const folder = String(req.body.folder ?? 'misc').replace(/[^a-z0-9/_-]/gi, '') || 'misc'
  const ext = (req.file.originalname.split('.').pop() ?? 'bin').toLowerCase()
  const rand = Math.random().toString(36).slice(2, 8)
  const path = `${folder}/${Date.now()}-${rand}.${ext}`

  const { error } = await supabaseAdmin.storage
    .from(BUCKET)
    .upload(path, req.file.buffer, { contentType: req.file.mimetype, upsert: false })
  if (error) return res.status(400).json({ error: error.message })

  const { data } = supabaseAdmin.storage.from(BUCKET).getPublicUrl(path)
  res.status(201).json({ data: { path, url: data.publicUrl } })
})
