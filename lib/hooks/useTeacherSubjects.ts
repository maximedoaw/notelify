'use client'
import { useState, useEffect } from 'react'
import { getSubjectsByTeacher } from '@/lib/firebase/firestore'
import { useAuth } from '@/providers/AuthProvider'
import type { Subject } from '@/lib/types'

export function useTeacherSubjects() {
  const { profile, user } = useAuth()
  const teacherId = profile?.uid ?? user?.uid
  const [subjects, setSubjects] = useState<Subject[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [tick, setTick] = useState(0)

  useEffect(() => {
    if (!teacherId) return
    setLoading(true)
    getSubjectsByTeacher(teacherId)
      .then(setSubjects)
      .catch((e: unknown) => setError(e instanceof Error ? e.message : 'Erreur'))
      .finally(() => setLoading(false))
  }, [teacherId, tick])

  return { subjects, loading, error, refresh: () => setTick(t => t + 1) }
}
