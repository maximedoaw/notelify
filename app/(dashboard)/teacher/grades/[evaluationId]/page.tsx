"use client"
import React, { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import { doc, getDoc, query, where, getDocs, collection } from 'firebase/firestore'
import { db } from '@/lib/firebase/config'
import { COLLECTIONS } from '@/lib/firebase/collections'
import { PageHeader } from '@/components/shared/PageHeader'
import { GradeTable } from '@/components/grades/GradeTable'
import { StatusBadge } from '@/components/shared/StatusBadge'
import type { Evaluation, UserProfile } from '@/lib/types'

export default function TeacherGradesPage() {
  const { evaluationId } = useParams() as { evaluationId: string }
  const [evaluation, setEvaluation] = useState<Evaluation | null>(null)
  const [students, setStudents] = useState<UserProfile[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!evaluationId) return
    setLoading(true)
    ;(async () => {
      const evDoc = await getDoc(doc(db, COLLECTIONS.EVALUATIONS, evaluationId))
      if (!evDoc.exists()) return
      const ev = { id: evDoc.id, ...(evDoc.data() as any) } as Evaluation
      setEvaluation(ev)

      // load students of the class
      const studentsSnap = await getDocs(query(collection(db, COLLECTIONS.USERS), where('classId', '==', ev.classId)))
      setStudents(studentsSnap.docs.map(d => ({ ...(d.data() as any), uid: d.id } as UserProfile)))
      setLoading(false)
    })()
  }, [evaluationId])

  if (loading || !evaluation) return <p className="text-sm text-stone-400">Chargement…</p>

  return (
    <div>
      <PageHeader title={evaluation.title} subtitle={evaluation.date} action={<StatusBadge status={evaluation.status} />} />

      <div className="mt-4">
        <GradeTable evaluationId={evaluationId} students={students} isLocked={evaluation.status === 'validated' || evaluation.status === 'submitted'} />
      </div>
    </div>
  )
}
