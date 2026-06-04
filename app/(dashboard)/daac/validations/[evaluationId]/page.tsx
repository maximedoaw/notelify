'use client'
import { useEffect, useState, use } from 'react'
import { useRouter } from 'next/navigation'
import { getEvaluationById, getAllUsers } from '@/lib/firebase/firestore'
import { PageHeader } from '@/components/shared/PageHeader'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { GradeTable } from '@/components/grades/GradeTable'
import ValidationPanel from '@/components/grades/ValidationPanel'
import type { Evaluation, UserProfile } from '@/lib/types'

interface Props { params: Promise<{ evaluationId: string }> }

export default function EvaluationValidationPage({ params }: Props) {
  const resolvedParams = use(params)
  const { evaluationId } = resolvedParams
  const router = useRouter()
  const [evaluation, setEvaluation] = useState<Evaluation | null>(null)
  const [students, setStudents] = useState<UserProfile[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function load() {
      setLoading(true)
      const ev = await getEvaluationById(evaluationId)
      setEvaluation(ev)
      if (ev) {
        const all = await getAllUsers()
        const studs = all.filter(u => u.role === 'student' && u.classId === ev.classId)
        setStudents(studs)
      }
      setLoading(false)
    }
    load()
  }, [evaluationId])

  function done() {
    router.push('/daac/validations')
  }

  if (loading || !evaluation) {
    return <p className="font-sans text-sm text-stone-400">Chargement…</p>
  }

  return (
    <div>
      <PageHeader title={evaluation.title} subtitle={`Eval. ${new Date(evaluation.date).toLocaleDateString('fr-FR')}`} action={<StatusBadge status={evaluation.status} />} />

      <div className="space-y-4">
        <GradeTable evaluationId={evaluationId} students={students} isLocked={true} />
        <ValidationPanel evaluation={evaluation} onDone={done} />
      </div>
    </div>
  )
}
