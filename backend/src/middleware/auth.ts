import type { NextFunction, Request, Response } from 'express'
import type { UserRole } from '@raito/shared'
import { supabaseAdmin, supabaseAnon } from '../lib/supabase.js'

export interface AuthedRequest extends Request {
  user?: { id: string; email: string | null; role: UserRole }
}

/**
 * Verifies the Bearer token (Supabase access token), loads the user's profile
 * role, and attaches `req.user`. Optionally restricts to a set of roles.
 */
export function requireAuth(roles?: UserRole[]) {
  return async (req: AuthedRequest, res: Response, next: NextFunction) => {
    try {
      const header = req.headers.authorization ?? ''
      const token = header.startsWith('Bearer ') ? header.slice(7) : null
      if (!token) return res.status(401).json({ error: 'Missing bearer token' })

      const { data, error } = await supabaseAnon.auth.getUser(token)
      if (error || !data.user) return res.status(401).json({ error: 'Invalid token' })

      const { data: profile, error: profileError } = await supabaseAdmin
        .from('profiles')
        .select('role')
        .eq('id', data.user.id)
        .single()

      // Never default to a privileged role: a failed/missing lookup must deny,
      // not silently grant admin (which also masked backend misconfiguration).
      if (profileError || !profile?.role) {
        return res.status(403).json({ error: 'No role assigned' })
      }
      const role = profile.role as UserRole
      if (roles && !roles.includes(role)) {
        return res.status(403).json({ error: 'Forbidden' })
      }

      req.user = { id: data.user.id, email: data.user.email ?? null, role }
      next()
    } catch (e) {
      console.error('auth error', e)
      res.status(500).json({ error: 'Auth failure' })
    }
  }
}
