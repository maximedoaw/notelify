import { useAuth } from '@/providers/AuthProvider'
import type { Role } from '@/lib/types'

interface RoleGuardProps {
  allowedRoles: Role[]
  children:     React.ReactNode
  fallback?:    React.ReactNode
}

export function RoleGuard({ allowedRoles, children, fallback = null }: RoleGuardProps) {
  const { profile, loading } = useAuth()
  if (loading)                                          return null
  if (!profile || !allowedRoles.includes(profile.role)) return <>{fallback}</>
  return <>{children}</>
}
