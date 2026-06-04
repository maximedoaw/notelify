'use client'
import { useState, useEffect, useMemo } from 'react'
import {
  getAllUsers,
  getAllSubjects,
  getValidatedGradesByTeacher,
  getEvaluationsByTeacher
} from '@/lib/firebase/firestore'
import { getMention, getMentionColor } from '@/lib/utils/grade'
import type { UserProfile, Subject, Grade, Evaluation } from '@/lib/types'

export interface TeacherStatsData {
  subjectAverages: Array<{ name: string; average: number }>
  mentionDistribution: Array<{ name: string; value: number; fill: string }>
  evaluationsTrend: Array<{ name: string; average: number; date: string; subjectName: string }>
}

export function useTeacherStats(teacherId?: string, subjectId?: string) {
  const [teachers, setTeachers] = useState<UserProfile[]>([])
  const [allSubjects, setAllSubjects] = useState<Subject[]>([])
  const [grades, setGrades] = useState<Grade[]>([])
  const [evaluations, setEvaluations] = useState<Evaluation[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // 1. Initial load of teachers and subjects
  useEffect(() => {
    async function loadInitial() {
      try {
        const [users, subs] = await Promise.all([
          getAllUsers(),
          getAllSubjects()
        ])
        setTeachers(users.filter(u => u.role === 'teacher'))
        setAllSubjects(subs)
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Erreur')
      } finally {
        setLoading(false)
      }
    }
    loadInitial()
  }, [])

  // 2. Load grades and evaluations when a teacher is selected
  useEffect(() => {
    if (!teacherId) {
      setGrades([])
      setEvaluations([])
      return
    }
    
    let isMounted = true
    setLoading(true)
    
    Promise.all([
      getValidatedGradesByTeacher(teacherId),
      getEvaluationsByTeacher(teacherId)
    ])
    .then(([fetchedGrades, fetchedEvals]) => {
      if (isMounted) {
        setGrades(fetchedGrades)
        setEvaluations(fetchedEvals.filter(e => e.status === 'validated'))
        setLoading(false)
      }
    })
    .catch(e => {
      if (isMounted) {
        setError(e instanceof Error ? e.message : 'Erreur')
        setLoading(false)
      }
    })
    
    return () => { isMounted = false }
  }, [teacherId])

  // 3. Compute stats
  const stats = useMemo<TeacherStatsData>(() => {
    if (!teacherId) return { subjectAverages: [], mentionDistribution: [], evaluationsTrend: [] }

    // Filter by subject if provided
    const filteredGrades = subjectId && subjectId !== 'all' 
      ? grades.filter(g => g.subjectId === subjectId)
      : grades

    const filteredEvals = subjectId && subjectId !== 'all'
      ? evaluations.filter(e => e.subjectId === subjectId)
      : evaluations

    // -- Chart 1: Subject (or Evaluation) Averages --
    let subjectAverages: Array<{ name: string; average: number }> = []
    if (!subjectId || subjectId === 'all') {
      // Group by subject
      const subjectMap = new Map<string, number[]>()
      filteredGrades.forEach(g => {
        if (g.value === null) return
        const sid = g.subjectId ?? 'unknown'
        const arr = subjectMap.get(sid) ?? []
        arr.push(g.value)
        subjectMap.set(sid, arr)
      })
      subjectAverages = Array.from(subjectMap.entries()).map(([sid, values]) => {
        const sub = allSubjects.find(s => s.id === sid)
        const avg = values.reduce((a, b) => a + b, 0) / values.length
        return { name: sub?.name ?? 'Inconnu', average: Math.round(avg * 100) / 100 }
      })
    } else {
      // Group by evaluation
      const evalMap = new Map<string, number[]>()
      filteredGrades.forEach(g => {
        if (g.value === null) return
        const eid = g.evaluationId
        const arr = evalMap.get(eid) ?? []
        arr.push(g.value)
        evalMap.set(eid, arr)
      })
      subjectAverages = Array.from(evalMap.entries()).map(([eid, values]) => {
        const ev = filteredEvals.find(e => e.id === eid)
        const avg = values.reduce((a, b) => a + b, 0) / values.length
        return { name: ev?.title ?? 'Éval inconnue', average: Math.round(avg * 100) / 100 }
      })
    }

    // -- Chart 2: Mention Distribution --
    const mentionCounts: Record<string, number> = {
      'Très Bien': 0, 'Bien': 0, 'Assez Bien': 0, 'Passable': 0, 'Insuffisant': 0
    }
    const fillColors: Record<string, string> = {
      'Très Bien': '#10b981', // sage-500
      'Bien': '#34d399',      // sage-400
      'Assez Bien': '#fbbf24', // amber-400
      'Passable': '#f59e0b',   // amber-500
      'Insuffisant': '#ef4444' // red-500
    }
    
    filteredGrades.forEach(g => {
      if (g.value === null) return
      const m = getMention(g.value)
      if (mentionCounts[m] !== undefined) mentionCounts[m]++
    })
    
    const mentionDistribution = Object.entries(mentionCounts)
      .filter(([_, count]) => count > 0)
      .map(([name, value]) => ({ name, value, fill: fillColors[name] }))

    // -- Chart 3: Evaluations Trend --
    // Sort evaluations chronologically
    const sortedEvals = [...filteredEvals].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
    const evaluationsTrend = sortedEvals.map(ev => {
      const evGrades = filteredGrades.filter(g => g.evaluationId === ev.id && g.value !== null)
      const avg = evGrades.length > 0 
        ? evGrades.reduce((a, b) => a + (b.value as number), 0) / evGrades.length 
        : 0
      const sub = allSubjects.find(s => s.id === ev.subjectId)
      return {
        name: ev.title,
        average: Math.round(avg * 100) / 100,
        date: new Date(ev.date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }),
        subjectName: sub?.name ?? ''
      }
    }).filter(e => e.average > 0) // only show if there are grades

    return { subjectAverages, mentionDistribution, evaluationsTrend }
  }, [teacherId, subjectId, grades, evaluations, allSubjects])

  return { teachers, allSubjects, stats, loading, error }
}
