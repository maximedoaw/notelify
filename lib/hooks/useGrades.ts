"use client"

import { useState, useEffect, useCallback } from 'react'
import {
  collection, query, where, onSnapshot,
  doc, writeBatch,
} from 'firebase/firestore'
import { db } from '@/lib/firebase/config'
import { COLLECTIONS } from '@/lib/firebase/collections'
import type { Grade } from '@/lib/types'

interface GradeUpdate {
  gradeId: string
  value: number | null
  comment?: string
}

interface UseGradesReturn {
  grades: Grade[]
  loading: boolean
  error: string | null
  saveGrades: (updates: GradeUpdate[]) => Promise<void>
  submitGrades: (evaluationId: string) => Promise<void>
}

export function useGrades(evaluationId: string): UseGradesReturn {
  const [grades, setGrades] = useState<Grade[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const q = query(
      collection(db, COLLECTIONS.GRADES),
      where('evaluationId', '==', evaluationId)
    )
    const unsub = onSnapshot(q, snap => {
      setGrades(snap.docs.map(d => ({ id: d.id, ...(d.data() as any) } as Grade)))
      setLoading(false)
    }, err => {
      setError(err.message)
      setLoading(false)
    })
    return () => unsub()
  }, [evaluationId])

  const saveGrades = useCallback(async (updates: GradeUpdate[]) => {
    const batch = writeBatch(db)
    updates.forEach(({ gradeId, value, comment }) => {
      batch.update(doc(db, COLLECTIONS.GRADES, gradeId), {
        value,
        comment: comment ?? '',
        status: 'draft',
      })
    })
    await batch.commit()
  }, [])

  const submitGrades = useCallback(async (evalId: string) => {
    const batch = writeBatch(db)
    const now = new Date().toISOString()
    grades.forEach(g => {
      batch.update(doc(db, COLLECTIONS.GRADES, g.id), {
        status: 'submitted',
        submittedAt: now,
      })
    })
    batch.update(doc(db, COLLECTIONS.EVALUATIONS, evalId), { status: 'submitted' })
    await batch.commit()
  }, [grades])

  return { grades, loading, error, saveGrades, submitGrades }
}

export default useGrades
