'use client'
import { PageHeader } from '@/components/shared/PageHeader'
import { useAuth } from '@/providers/AuthProvider'
import { StudentOverview } from '@/components/student/StudentOverview'

export default function OverviewPage() {
  const { profile } = useAuth()

  return (
    <div>
      <PageHeader
        title="Vue d'ensemble"
        subtitle="Bienvenue sur EvalTrack"
      />
      
      {profile?.role === 'student' ? (
        <StudentOverview />
      ) : (
        <p className="font-sans text-sm text-stone-500 mt-6">Sélectionne une section dans la sidebar pour commencer.</p>
      )}
    </div>
  )
}
