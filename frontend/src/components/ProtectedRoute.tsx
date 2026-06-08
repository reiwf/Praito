import type { ReactNode } from 'react'
import { Navigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'

type Role = 'admin' | 'driver'

export function ProtectedRoute({
  children,
  allow,
}: {
  children: ReactNode
  allow: Role[]
}) {
  const { session, role, loading } = useAuth()

  if (loading) {
    return <div className="flex h-screen items-center justify-center bg-bg text-faint">Loading…</div>
  }
  if (!session) return <Navigate to="/login" replace />
  if (role && !allow.includes(role)) {
    // Send users to their home surface if they hit the wrong area.
    return <Navigate to={role === 'driver' ? '/driver' : '/'} replace />
  }
  return <>{children}</>
}
