'use client'
import { useMemo } from 'react'
import { useStudentGrades } from '@/lib/hooks/useStudentGrades'
import { useSubjects } from '@/lib/hooks/useSubjects'
import { useAuth } from '@/providers/AuthProvider'
import {
  computeWeightedAverage,
  getMention,
  getMentionColor,
  getGradeColor,
} from '@/lib/utils/grade'
import { PageHeader } from '@/components/shared/PageHeader'
import { EmptyState } from '@/components/shared/EmptyState'
import { ListChecks } from 'lucide-react'

export default function StudentGradesPage() {
  const { profile } = useAuth()
  const { grades, loading } = useStudentGrades()
  const { subjects } = useSubjects()

  const average = useMemo(() => computeWeightedAverage(grades, subjects), [grades, subjects])
  const mention = getMention(average)

  const bySubject = useMemo(() => {
    const map = new Map<string, typeof grades>()
    grades.forEach(g => {
      const key = g.subjectId ?? 'unknown'
      const arr = map.get(key) ?? []
      arr.push(g)
      map.set(key, arr)
    })
    return map
  }, [grades])

  return (
    <div>
      <PageHeader title="Mes notes" subtitle={profile?.displayName} />

      {loading ? (
        <p className="font-sans text-sm text-stone-400">Chargement…</p>
      ) : grades.length === 0 ? (
        <EmptyState
          icon={<ListChecks size={40} />}
          title="Aucune note disponible"
          description="Vos notes apparaîtront ici une fois validées par le DAAC."
        />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-4 mb-6">
            <div className="bg-white border border-stone-200 rounded-xl shadow-card p-4">
              <p className="font-sans text-xs text-stone-400 mb-1">Moyenne générale</p>
              <p className={`font-display text-3xl font-semibold ${getGradeColor(average)}`}>
                {average.toFixed(2)}
              </p>
              <p className="font-sans text-xs text-stone-400 mt-0.5">/20</p>
            </div>
            <div className="bg-white border border-stone-200 rounded-xl shadow-card p-4">
              <p className="font-sans text-xs text-stone-400 mb-1">Mention</p>
              <p className={`font-display text-xl font-semibold ${getMentionColor(average)}`}>
                {mention}
              </p>
            </div>
          </div>

          <div className="space-y-4">
            {Array.from(bySubject.entries()).map(([subjectId, subjectGrades]) => {
              const subject = subjects.find(s => s.id === subjectId)
              return (
                <div key={subjectId} className="bg-white border border-stone-200 rounded-xl shadow-card overflow-hidden">
                  <div className="px-4 py-3 border-b border-stone-100 bg-stone-50 flex items-center justify-between">
                    <div>
                      <p className="font-sans text-sm font-medium text-stone-700">{subject?.name ?? '—'}</p>
                      <p className="font-sans text-xs text-stone-400">{subject?.code} · Coeff. {subject?.coefficient}</p>
                    </div>
                  </div>
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-stone-100">
                        <th scope="col" className="px-4 py-2 text-left text-xs font-medium text-stone-400 font-sans">Évaluation</th>
                        <th scope="col" className="px-4 py-2 text-center text-xs font-medium text-stone-400 font-sans w-24">Note</th>
                        <th scope="col" className="px-4 py-2 text-left text-xs font-medium text-stone-400 font-sans">Commentaire</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-50">
                      {subjectGrades.map(g => (
                        <tr key={g.id} className="hover:bg-stone-50/50">
                          <td className="px-4 py-2 font-sans text-sm text-stone-600">Évaluation</td>
                          <td className={`px-4 py-2 text-center font-sans text-sm font-medium ${getGradeColor(g.value)}`}>
                            {g.value !== null ? `${g.value}/20` : 'ABS'}
                          </td>
                          <td className="px-4 py-2 font-sans text-xs text-stone-400">{g.comment || '—'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )
            })}
          </div>
        </>
      )}
    </div>
  )
}
