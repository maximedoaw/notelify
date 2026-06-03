"use client"

import { useState, useCallback } from 'react'
import { useDebouncedCallback } from 'use-debounce'
import { useGrades } from '@/lib/hooks/useGrades'
import { getGradeColor } from '@/lib/utils/grade'
import ConfirmDialog from '@/components/shared/ConfirmDialog'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { useToast } from '@/components/ui/use-toast'
import { cn } from '@/lib/utils'
import type { UserProfile } from '@/lib/types'

interface GradeTableProps {
  evaluationId: string
  students: UserProfile[]
  isLocked: boolean
}

export function GradeTable({ evaluationId, students, isLocked }: GradeTableProps) {
  const { grades, loading, saveGrades, submitGrades } = useGrades(evaluationId)
  const { toast } = useToast()
  const [localValues, setLocalValues] = useState<Record<string, number | null>>({})

  const autoSave = useDebouncedCallback(async (updates: any) => {
    try {
      await saveGrades(updates)
    } catch {
      toast({ title: 'Erreur de sauvegarde', variant: 'destructive' })
    }
  }, 800)

  const handleChange = useCallback((gradeId: string, raw: string) => {
    const parsed = raw === '' ? null : parseFloat(raw)
    const value = parsed !== null && (parsed < 0 || parsed > 20) ? null : parsed
    setLocalValues(prev => ({ ...prev, [gradeId]: value }))
    autoSave([{ gradeId, value }])
  }, [autoSave])

  async function handleSubmit() {
    try {
      await submitGrades(evaluationId)
      toast({ title: 'Notes soumises', description: 'En attente de validation DAAC.' })
    } catch {
      toast({ title: 'Erreur', variant: 'destructive' })
    }
  }

  if (loading) return <GradeTableSkeleton />

  return (
    <div className="bg-white border border-stone-200 rounded-xl shadow-card overflow-hidden">
      <table className="w-full">
        <thead>
          <tr className="border-b border-stone-200 bg-stone-50">
            <th className="px-4 py-3 text-left text-xs font-medium text-stone-400 font-sans uppercase tracking-wide">Étudiant</th>
            <th className="px-4 py-3 text-center text-xs font-medium text-stone-400 font-sans uppercase tracking-wide w-28">Note /20</th>
            <th className="px-4 py-3 text-left text-xs font-medium text-stone-400 font-sans uppercase tracking-wide">Commentaire</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-stone-100">
          {grades.map(grade => {
            const student = students.find(s => s.uid === grade.studentId)
            const currentValue = localValues[grade.id] ?? grade.value

            return (
              <tr key={grade.id} className="hover:bg-stone-50/50 transition-colors">
                <td className="px-4 py-3 font-sans text-sm text-stone-700">{student?.displayName ?? '—'}</td>
                <td className="px-4 py-3 text-center">
                  <Input
                    type="number" min={0} max={20} step={0.25}
                    value={currentValue ?? ''}
                    onChange={e => handleChange(grade.id, e.target.value)}
                    disabled={isLocked}
                    placeholder="—"
                    className={cn('w-20 text-center font-sans text-sm mx-auto', 'border-stone-200 focus-visible:ring-amber-400/30', getGradeColor(currentValue))}
                  />
                </td>
                <td className="px-4 py-3">
                  <Input
                    value={grade.comment ?? ''}
                    onChange={e => autoSave([{ gradeId: grade.id, value: currentValue, comment: e.target.value }])}
                    disabled={isLocked}
                    placeholder="Optionnel…"
                    className="border-stone-200 font-sans text-sm focus-visible:ring-amber-400/30 text-stone-600"
                  />
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>

      {!isLocked && (
        <div className="px-4 py-3 border-t border-stone-200 flex justify-end gap-2">
          <ConfirmDialog title="Soumettre les notes" description="Les notes seront envoyées au DAAC pour validation. Vous ne pourrez plus les modifier." onConfirm={handleSubmit}>
            <Button className="bg-amber-400 hover:bg-amber-500 text-white font-sans">Soumettre pour validation</Button>
          </ConfirmDialog>
        </div>
      )}
    </div>
  )
}

function GradeTableSkeleton() {
  return (
    <div className="bg-white border border-stone-200 rounded-xl shadow-card overflow-hidden">
      {[...Array(5)].map((_, i) => (
        <div key={i} className="px-4 py-3 border-b border-stone-100 flex gap-4">
          <div className="h-4 bg-stone-100 rounded w-40 animate-pulse" />
          <div className="h-4 bg-stone-100 rounded w-16 animate-pulse" />
          <div className="h-4 bg-stone-100 rounded w-32 animate-pulse" />
        </div>
      ))}
    </div>
  )
}

export default GradeTable
