"use client"

import { useState, useEffect } from 'react'
import { getEvaluationsByTeacher } from '@/lib/firebase/firestore'
import { useAuth } from '@/providers/AuthProvider'
import type { Evaluation } from '@/lib/types'

export function useEvaluations() {
  const { profile, user } = useAuth()
  const teacherId = profile?.uid ?? user?.uid
  const [evaluations, setEvals] = useState<Evaluation[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [tick, setTick] = useState(0)

  useEffect(() => {
    if (!teacherId) return
    setLoading(true)
    getEvaluationsByTeacher(teacherId)
      .then(setEvals)
      .catch(e => setError(e instanceof Error ? e.message : 'Erreur'))
      .finally(() => setLoading(false))
  }, [teacherId, tick])

  return { evaluations, loading, error, refresh: () => setTick(t => t + 1) }
}

export default useEvaluations
