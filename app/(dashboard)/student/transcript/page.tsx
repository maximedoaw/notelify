'use client'
import { useMemo } from 'react'
import { useStudentGrades } from '@/lib/hooks/useStudentGrades'
import { useSubjects } from '@/lib/hooks/useSubjects'
import { useAuth } from '@/providers/AuthProvider'
import { PageHeader } from '@/components/shared/PageHeader'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Download, Printer } from 'lucide-react'
import { computeWeightedAverage, getMention } from '@/lib/utils/grade'

export default function StudentTranscriptPage() {
  const { profile } = useAuth()
  const { grades, loading } = useStudentGrades()
  const { subjects } = useSubjects()

  const average = useMemo(() => computeWeightedAverage(grades, subjects), [grades, subjects])
  const mention = getMention(average)
  const validGrades = grades.filter(g => g.value !== null)

  if (!profile) return null

  return (
    <div className="print:m-0 print:p-0">
      <div className="print:hidden">
        <PageHeader
          title="Mon relevé de notes"
          subtitle="Téléchargez votre relevé officiel"
          action={
            !loading && validGrades.length > 0 ? (
              <Button onClick={() => window.print()} className="bg-amber-400 hover:bg-amber-500 text-white font-sans gap-2">
                <Printer size={16} />
                Imprimer / PDF
              </Button>
            ) : null
          }
        />
      </div>

      <div className="bg-white border border-stone-200 rounded-xl shadow-card p-8 print:shadow-none print:border-none print:p-0">
        {loading ? (
          <div className="space-y-3 print:hidden">
            {[...Array(5)].map((_, i) => (
              <Skeleton key={i} className="h-8 w-full" />
            ))}
          </div>
        ) : validGrades.length === 0 ? (
          <p className="font-sans text-sm text-stone-400 text-center py-8 print:hidden">Aucune note validée pour le moment.</p>
        ) : (
          <div className="print:block">
            <div className="hidden print:block mb-8 border-b border-stone-200 pb-6">
              <h1 className="text-2xl font-bold font-display text-stone-800">Relevé de notes</h1>
              <p className="text-sm text-stone-500 font-sans mt-1">EvalTrack · Année 2024-2025</p>
              <div className="mt-6">
                <p className="font-bold text-stone-800">{profile.displayName}</p>
                <p className="text-sm text-stone-500">{profile.email}</p>
              </div>
            </div>

            <h3 className="font-display font-medium text-stone-800 mb-4 print:text-lg">Détail par matière</h3>
            
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-stone-200 bg-stone-50 print:bg-transparent">
                  <th className="py-3 px-4 font-sans text-xs font-semibold text-stone-500 uppercase">Matière</th>
                  <th className="py-3 px-4 font-sans text-xs font-semibold text-stone-500 uppercase text-center">Note</th>
                  <th className="py-3 px-4 font-sans text-xs font-semibold text-stone-500 uppercase text-center">Coeff.</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {validGrades.map(g => {
                  const sub = subjects.find(s => s.id === g.subjectId)
                  return (
                    <tr key={g.id}>
                      <td className="py-3 px-4 font-sans text-sm text-stone-700">{sub?.name ?? '—'}</td>
                      <td className="py-3 px-4 font-sans text-sm font-medium text-stone-800 text-center">{g.value}/20</td>
                      <td className="py-3 px-4 font-sans text-sm text-stone-500 text-center">{sub?.coefficient ?? '—'}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>

            <div className="mt-8 p-6 bg-stone-50 rounded-lg flex justify-between items-center print:bg-transparent print:border print:border-stone-200 print:rounded-none">
              <div>
                <p className="text-xs text-stone-500 uppercase font-semibold">Moyenne générale</p>
                <p className="text-xl font-bold text-stone-800 mt-1">{average.toFixed(2)}/20</p>
              </div>
              <div className="text-right">
                <p className="text-xs text-stone-500 uppercase font-semibold">Mention</p>
                <p className="text-lg font-medium text-stone-800 mt-1">{mention}</p>
              </div>
            </div>

            <p className="hidden print:block text-xs text-stone-400 mt-12 text-center">Document généré automatiquement — EvalTrack</p>
          </div>
        )}
      </div>
    </div>
  )
}
