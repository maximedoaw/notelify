'use client'
import { useState, useEffect } from 'react'
import { getAllClasses } from '@/lib/firebase/firestore'
import type { Class } from '@/lib/types'

export function useClasses() {
  const [classes, setClasses] = useState<Class[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [tick, setTick] = useState(0)

  useEffect(() => {
    setLoading(true)
    getAllClasses()
      .then(setClasses)
      .catch(e => setError(e instanceof Error ? e.message : 'Erreur'))
      .finally(() => setLoading(false))
  }, [tick])

  return { classes, loading, error, refresh: () => setTick(t => t + 1) }
}
