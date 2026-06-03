'use client'
import { useState, useEffect } from 'react'
import { getAllSubjects } from '@/lib/firebase/firestore'
import type { Subject } from '@/lib/types'

export function useSubjects() {
  const [subjects, setSubjects] = useState<Subject[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [tick, setTick] = useState(0)

  useEffect(() => {
    setLoading(true)
    getAllSubjects()
      .then(setSubjects)
      .catch((e: unknown) => setError(e instanceof Error ? e.message : 'Erreur'))
      .finally(() => setLoading(false))
  }, [tick])

  return { subjects, loading, error, refresh: () => setTick(t => t + 1) }
}
