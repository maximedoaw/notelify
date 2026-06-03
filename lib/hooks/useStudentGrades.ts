'use client'
import { useState, useEffect } from 'react'
import { getValidatedGradesByStudent } from '@/lib/firebase/firestore'
import { useAuth } from '@/providers/AuthProvider'
import type { Grade } from '@/lib/types'

export function useStudentGrades() {
  const { profile } = useAuth()
  const [grades, setGrades] = useState<Grade[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!profile?.uid) return
    setLoading(true)
    getValidatedGradesByStudent(profile.uid)
      .then(setGrades)
      .catch(e => setError(e instanceof Error ? e.message : 'Erreur'))
      .finally(() => setLoading(false))
  }, [profile?.uid])

  return { grades, loading, error }
}
