'use client'
import { useState, useEffect } from 'react'
import { getAllClasses, getAllUsers, getAllSubjects, getValidatedGradesByClass }
  from '@/lib/firebase/firestore'
import { computeClassStats, type ClassStats } from '@/lib/utils/stats'
import type { Class } from '@/lib/types'

interface ClassStatsEntry {
  classe: Class
  stats:  ClassStats
}

export function useClassStats() {
  const [data,    setData]    = useState<ClassStatsEntry[]>([])
  const [loading, setLoading] = useState(true)
  const [error,   setError]   = useState<string | null>(null)

  useEffect(() => {
    async function load() {
      try {
        const [classes, allUsers, allSubjects] = await Promise.all([
          getAllClasses(),
          getAllUsers(),
          getAllSubjects(),
        ])

        const entries = await Promise.all(
          classes.map(async classe => {
            const grades   = await getValidatedGradesByClass(classe.id)
            const students = allUsers.filter(
              u => u.role === 'student' && u.classId === classe.id
            )
            const subjects = allSubjects.filter(s => s.classId === classe.id)
            const stats    = computeClassStats(students, grades, subjects)
            return { classe, stats }
          })
        )

        setData(entries)
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Erreur')
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [])

  return { data, loading, error }
}
