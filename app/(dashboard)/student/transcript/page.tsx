'use client'
import dynamic from 'next/dynamic'
import { useMemo } from 'react'
import { PDFDownloadLink } from '@react-pdf/renderer'
import { useStudentGrades } from '@/lib/hooks/useStudentGrades'
import { useSubjects } from '@/lib/hooks/useSubjects'
import { useAuth } from '@/providers/AuthProvider'
import { PageHeader } from '@/components/shared/PageHeader'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Download } from 'lucide-react'

const TranscriptPDF = dynamic(
  () => import('@/components/student/TranscriptPDF').then(m => m.TranscriptPDF),
  { ssr: false, loading: () => <Skeleton className="h-10 w-40" /> }
)

export default function StudentTranscriptPage() {
  const { profile } = useAuth()
  const { grades, loading } = useStudentGrades()
  const { subjects } = useSubjects()

  if (!profile) return null

  return (
    <div>
      <PageHeader
        title="Mon relevé de notes"
        subtitle="Téléchargez votre relevé officiel"
        action={
          !loading && grades.length > 0 ? (
            <PDFDownloadLink
              document={
                <TranscriptPDF
                  student={profile}
                  grades={grades}
                  subjects={subjects}
                  year="2024-2025"
                />
              }
              fileName={`releve_${profile.displayName.replace(/\s+/g, '_')}.pdf`}
            >
              {((props: any) => (
                  <Button disabled={props.loading} className="bg-amber-400 hover:bg-amber-500 text-white font-sans gap-2">
                    <Download size={16} />
                    {props.loading ? 'Génération…' : 'Télécharger le relevé'}
                  </Button>
                ))}
            </PDFDownloadLink>
          ) : null
        }
      />

      <div className="bg-white border border-stone-200 rounded-xl shadow-card p-6">
        {loading ? (
          <div className="space-y-3">
            {[...Array(5)].map((_, i) => (
              <Skeleton key={i} className="h-8 w-full" />
            ))}
          </div>
        ) : grades.length === 0 ? (
          <p className="font-sans text-sm text-stone-400 text-center py-8">Aucune note validée pour le moment.</p>
        ) : (
          <p className="font-sans text-sm text-stone-500">{grades.length} note{grades.length > 1 ? 's' : ''} validée{grades.length > 1 ? 's' : ''}. Cliquez sur "Télécharger le relevé" pour obtenir votre document PDF.</p>
        )}
      </div>
    </div>
  )
}
