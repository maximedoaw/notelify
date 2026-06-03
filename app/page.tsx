"use client"
import { useAuth }        from '@/providers/AuthProvider'
import { LoginPage }      from '@/components/auth/LoginPage'
import { DashboardShell } from '@/components/layout/DashboardShell'
import { LoadingScreen }  from '@/components/shared/LoadingScreen'

export default function RootPage() {
  const { profile, loading } = useAuth()

  if (loading)   return <LoadingScreen />
  if (!profile)  return <LoginPage />
  return <DashboardShell />
}
