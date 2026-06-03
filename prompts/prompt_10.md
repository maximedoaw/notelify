# 10 — Module DAAC : Statistiques par classe

> **Contexte :** Voir `00_regles_et_contexte.md`. Le cycle complet notes → validation → consultation est opérationnel (`07`–`08` terminés).  
> **Résultat attendu :** Le DAAC dispose d'une page de statistiques affichant les moyennes par classe, le taux de réussite, et les résultats par matière.

---

## Ordre d'implémentation

```
fonctions Firestore → hook useClassStats → composant StatsCard → page stats
```

---

## 1. `lib/firebase/firestore.ts` — Fonctions stats

Ajoute dans le fichier centralisé existant :

```ts
import { collection, getDocs, query, where } from 'firebase/firestore'
import { db }          from './config'
import { COLLECTIONS } from './collections'
import type { Grade, Subject, UserProfile } from '@/lib/types'

/**
 * Récupère toutes les notes validées d'une classe
 * (via les étudiants inscrits dans cette classe)
 */
export async function getValidatedGradesByClass(classId: string): Promise<Grade[]> {
  const studentsSnap = await getDocs(
    query(collection(db, COLLECTIONS.USERS), where('classId', '==', classId))
  )
  const studentIds = studentsSnap.docs.map(d => d.id)
  if (studentIds.length === 0) return []

  // Firestore limite 'in' à 30 éléments — on batch si nécessaire
  const chunks: string[][] = []
  for (let i = 0; i < studentIds.length; i += 30) {
    chunks.push(studentIds.slice(i, i + 30))
  }

  const results: Grade[] = []
  await Promise.all(
    chunks.map(async chunk => {
      const snap = await getDocs(
        query(
          collection(db, COLLECTIONS.GRADES),
          where('studentId', 'in', chunk),
          where('status', '==', 'validated')
        )
      )
      snap.docs.forEach(d => results.push({ id: d.id, ...d.data() } as Grade))
    })
  )
  return results
}
```

---

## 2. `lib/utils/stats.ts`

Utilitaires de calcul statistiques — **à ne créer que dans ce fichier, jamais ailleurs** :

```ts
import type { Grade, Subject, UserProfile } from '@/lib/types'
import { computeWeightedAverage, getMention } from './grade'

export interface StudentStat {
  student: UserProfile
  average: number
  mention: string
  gradeCount: number
}

export interface SubjectStat {
  subject:       Subject
  average:       number
  passRate:      number   // % >= 10
  highestGrade:  number | null
  lowestGrade:   number | null
}

export interface ClassStats {
  studentStats: StudentStat[]
  subjectStats: SubjectStat[]
  classAverage: number
  passRate:     number   // % d'étudiants avec moyenne >= 10
}

export function computeClassStats(
  students: UserProfile[],
  grades:   Grade[],
  subjects: Subject[]
): ClassStats {

  // ── Stats par étudiant ─────────────────────────────────────────────────────
  const studentStats: StudentStat[] = students.map(student => {
    const studentGrades = grades.filter(g => g.studentId === student.uid)
    const average       = computeWeightedAverage(studentGrades, subjects)
    return {
      student,
      average,
      mention:    getMention(average),
      gradeCount: studentGrades.filter(g => g.value !== null).length,
    }
  })

  // ── Stats par matière ──────────────────────────────────────────────────────
  const subjectStats: SubjectStat[] = subjects.map(subject => {
    const subjectGrades = grades.filter(
      g => g.subjectId === subject.id && g.value !== null
    )
    const values = subjectGrades.map(g => g.value as number)

    const average      = values.length > 0
      ? Math.round((values.reduce((a, b) => a + b, 0) / values.length) * 100) / 100
      : 0
    const passRate     = values.length > 0
      ? Math.round((values.filter(v => v >= 10).length / values.length) * 100)
      : 0
    const highestGrade = values.length > 0 ? Math.max(...values) : null
    const lowestGrade  = values.length > 0 ? Math.min(...values) : null

    return { subject, average, passRate, highestGrade, lowestGrade }
  })

  // ── Stats globales ─────────────────────────────────────────────────────────
  const classAverage = studentStats.length > 0
    ? Math.round(
        (studentStats.reduce((a, b) => a + b.average, 0) / studentStats.length) * 100
      ) / 100
    : 0

  const passRate = studentStats.length > 0
    ? Math.round(
        (studentStats.filter(s => s.average >= 10).length / studentStats.length) * 100
      )
    : 0

  return { studentStats, subjectStats, classAverage, passRate }
}
```

---

## 3. `lib/hooks/useClassStats.ts`

```ts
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
```

---

## 4. `components/stats/StatsCard.tsx`

```tsx
import { cn } from '@/lib/utils/cn'

interface StatsCardProps {
  label:      string
  value:      string | number
  sublabel?:  string
  variant?:   'default' | 'success' | 'warning' | 'danger'
}

const VARIANT_CLASSES: Record<NonNullable<StatsCardProps['variant']>, string> = {
  default: 'text-stone-900',
  success: 'text-sage-600',
  warning: 'text-amber-600',
  danger:  'text-red-600',
}

export function StatsCard({ label, value, sublabel, variant = 'default' }: StatsCardProps) {
  return (
    <div className="bg-white border border-stone-200 rounded-xl shadow-card p-4">
      <p className="font-sans text-xs text-stone-400 mb-1">{label}</p>
      <p className={cn(
        'font-display text-3xl font-semibold leading-tight',
        VARIANT_CLASSES[variant]
      )}>
        {value}
      </p>
      {sublabel && (
        <p className="font-sans text-xs text-stone-400 mt-1">{sublabel}</p>
      )}
    </div>
  )
}
```

---

## 5. `app/(dashboard)/daac/stats/page.tsx`

```tsx
'use client'
import { useState }     from 'react'
import { useClassStats } from '@/lib/hooks/useClassStats'
import { StatsCard }     from '@/components/stats/StatsCard'
import { PageHeader }    from '@/components/shared/PageHeader'
import { EmptyState }    from '@/components/shared/EmptyState'
import { getMentionColor } from '@/lib/utils/grade'
import { cn }            from '@/lib/utils/cn'
import { BarChart3 }     from 'lucide-react'

export default function DAACStatsPage() {
  const { data, loading, error } = useClassStats()
  const [selectedIndex, setSelectedIndex] = useState(0)

  if (loading) {
    return (
      <div>
        <PageHeader title="Statistiques" subtitle="Chargement des données…" />
        <p className="font-sans text-sm text-stone-400">Calcul en cours…</p>
      </div>
    )
  }

  if (error) {
    return (
      <div>
        <PageHeader title="Statistiques" />
        <p className="font-sans text-sm text-red-600">{error}</p>
      </div>
    )
  }

  if (data.length === 0) {
    return (
      <div>
        <PageHeader title="Statistiques" />
        <EmptyState
          icon={<BarChart3 size={40} />}
          title="Aucune donnée"
          description="Les statistiques apparaîtront dès que des notes seront validées."
        />
      </div>
    )
  }

  const current = data[selectedIndex]
  const { stats, classe } = current

  return (
    <div>
      <PageHeader
        title="Statistiques"
        subtitle="Résultats par classe — notes validées uniquement"
      />

      {/* Sélecteur de classe */}
      {data.length > 1 && (
        <div className="flex gap-2 mb-6 flex-wrap">
          {data.map(({ classe: c }, i) => (
            <button
              key={c.id}
              onClick={() => setSelectedIndex(i)}
              className={cn(
                'px-3 py-1.5 rounded-lg font-sans text-sm transition-colors',
                i === selectedIndex
                  ? 'bg-amber-400 text-white font-medium'
                  : 'bg-white border border-stone-200 text-stone-600 hover:border-amber-200'
              )}
            >
              {c.name}
            </button>
          ))}
        </div>
      )}

      {/* KPI globaux */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
        <StatsCard
          label="Moyenne de classe"
          value={`${stats.classAverage.toFixed(2)}/20`}
          variant={stats.classAverage >= 10 ? 'success' : 'danger'}
        />
        <StatsCard
          label="Taux de réussite"
          value={`${stats.passRate}%`}
          sublabel="moyenne ≥ 10"
          variant={stats.passRate >= 50 ? 'success' : 'warning'}
        />
        <StatsCard
          label="Étudiants"
          value={stats.studentStats.length}
          sublabel={`dans ${classe.name}`}
        />
        <StatsCard
          label="Matières"
          value={stats.subjectStats.length}
          sublabel="avec notes validées"
        />
      </div>

      {/* Stats par matière */}
      {stats.subjectStats.length > 0 && (
        <div className="mb-8">
          <h2 className="font-display text-lg font-medium text-stone-800 mb-4">
            Résultats par matière
          </h2>
          <div className="bg-white border border-stone-200 rounded-xl shadow-card overflow-hidden">
            <table className="w-full">
              <thead>
                <tr className="border-b border-stone-200 bg-stone-50">
                  {['Matière', 'Moyenne', 'Réussite', 'Max', 'Min'].map(h => (
                    <th key={h} scope="col"
                        className="px-4 py-3 text-left text-xs font-medium
                                   text-stone-400 font-sans uppercase tracking-wide">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {stats.subjectStats.map(({ subject, average, passRate, highestGrade, lowestGrade }) => (
                  <tr key={subject.id} className="hover:bg-stone-50/50">
                    <td className="px-4 py-3">
                      <p className="font-sans text-sm font-medium text-stone-700">
                        {subject.name}
                      </p>
                      <p className="font-sans text-xs text-stone-400">{subject.code}</p>
                    </td>
                    <td className={cn(
                      'px-4 py-3 font-sans text-sm font-medium',
                      average >= 14 ? 'text-sage-600'
                        : average >= 10 ? 'text-stone-700'
                        : 'text-red-600'
                    )}>
                      {average.toFixed(2)}/20
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className="flex-1 bg-stone-100 rounded-full h-1.5 max-w-16">
                          <div
                            className={cn(
                              'h-1.5 rounded-full',
                              passRate >= 50 ? 'bg-sage-400' : 'bg-amber-400'
                            )}
                            style={{ width: `${passRate}%` }}
                          />
                        </div>
                        <span className="font-sans text-xs text-stone-500">{passRate}%</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 font-sans text-sm text-stone-500">
                      {highestGrade !== null ? `${highestGrade}/20` : '—'}
                    </td>
                    <td className="px-4 py-3 font-sans text-sm text-stone-500">
                      {lowestGrade !== null ? `${lowestGrade}/20` : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Classement des étudiants */}
      {stats.studentStats.length > 0 && (
        <div>
          <h2 className="font-display text-lg font-medium text-stone-800 mb-4">
            Résultats par étudiant
          </h2>
          <div className="bg-white border border-stone-200 rounded-xl shadow-card overflow-hidden">
            <table className="w-full">
              <thead>
                <tr className="border-b border-stone-200 bg-stone-50">
                  {['Rang', 'Étudiant', 'Moyenne', 'Mention', 'Notes saisies'].map(h => (
                    <th key={h} scope="col"
                        className="px-4 py-3 text-left text-xs font-medium
                                   text-stone-400 font-sans uppercase tracking-wide">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {[...stats.studentStats]
                  .sort((a, b) => b.average - a.average)
                  .map(({ student, average, mention, gradeCount }, idx) => (
                    <tr key={student.uid} className="hover:bg-stone-50/50">
                      <td className="px-4 py-3 font-sans text-sm text-stone-400 w-12">
                        {idx + 1}
                      </td>
                      <td className="px-4 py-3 font-sans text-sm font-medium text-stone-700">
                        {student.displayName}
                      </td>
                      <td className={cn(
                        'px-4 py-3 font-sans text-sm font-medium',
                        average >= 14 ? 'text-sage-600'
                          : average >= 10 ? 'text-stone-700'
                          : 'text-red-600'
                      )}>
                        {average.toFixed(2)}/20
                      </td>
                      <td className={cn(
                        'px-4 py-3 font-sans text-sm',
                        getMentionColor(average)
                      )}>
                        {mention}
                      </td>
                      <td className="px-4 py-3 font-sans text-sm text-stone-400">
                        {gradeCount}
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
```

---

## Critères de succès

- La page affiche un sélecteur de classe si plusieurs classes existent
- Les 4 KPI (moyenne, taux réussite, nb étudiants, nb matières) sont corrects
- La barre de progression du taux de réussite est verte ≥ 50%, orange sinon
- Le classement des étudiants est trié par moyenne décroissante
- `computeClassStats` est la seule source de calcul — ne pas dupliquer dans la page
- Aucune erreur TypeScript