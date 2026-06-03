# 08 — Module Étudiant : Consultation des notes & Relevé de notes

> **Contexte :** Voir `00_regles_et_contexte.md`. Le cycle de validation est en place (`07` terminé).  
> **Résultat attendu :** L'étudiant peut consulter ses notes validées par matière, voir sa moyenne pondérée et sa mention, et télécharger un relevé de notes en PDF.

---

## Ordre d'implémentation

```
fonctions Firestore → hook useStudentGrades → page grades → composant TranscriptPDF → page transcript
```

---

## 1. `lib/firebase/firestore.ts` — Fonctions étudiant

Ajoute dans le fichier centralisé existant :

```ts
export async function getValidatedGradesByStudent(studentId: string): Promise<Grade[]> {
  const snap = await getDocs(
    query(
      collection(db, COLLECTIONS.GRADES),
      where('studentId', '==', studentId),
      where('status',    '==', 'validated')
    )
  )
  return snap.docs.map(d => ({ id: d.id, ...d.data() } as Grade))
}
```

---

## 2. `lib/hooks/useStudentGrades.ts`

```ts
'use client'
import { useState, useEffect } from 'react'
import { getValidatedGradesByStudent } from '@/lib/firebase/firestore'
import { useAuth }                     from '@/providers/AuthProvider'
import type { Grade }                  from '@/lib/types'

export function useStudentGrades() {
  const { profile }               = useAuth()
  const [grades,  setGrades]      = useState<Grade[]>([])
  const [loading, setLoading]     = useState(true)
  const [error,   setError]       = useState<string | null>(null)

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
```

---

## 3. `app/(dashboard)/student/grades/page.tsx`

```tsx
'use client'
import { useMemo }          from 'react'
import { useStudentGrades } from '@/lib/hooks/useStudentGrades'
import { useSubjects }      from '@/lib/hooks/useSubjects'
import { useAuth }          from '@/providers/AuthProvider'
import {
  computeWeightedAverage,
  getMention,
  getMentionColor,
  getGradeColor,
} from '@/lib/utils/grade'
import { PageHeader } from '@/components/shared/PageHeader'
import { EmptyState } from '@/components/shared/EmptyState'
import { ListChecks } from 'lucide-react'

export default function StudentGradesPage() {
  const { profile }        = useAuth()
  const { grades, loading } = useStudentGrades()
  const { subjects }        = useSubjects()

  const average = useMemo(
    () => computeWeightedAverage(grades, subjects),
    [grades, subjects]
  )
  const mention = getMention(average)

  // Regrouper les notes par matière
  const bySubject = useMemo(() => {
    const map = new Map<string, typeof grades>()
    grades.forEach(g => {
      const arr = map.get(g.subjectId) ?? []
      arr.push(g)
      map.set(g.subjectId, arr)
    })
    return map
  }, [grades])

  return (
    <div>
      <PageHeader
        title="Mes notes"
        subtitle={profile?.displayName}
      />

      {loading ? (
        <p className="font-sans text-sm text-stone-400">Chargement…</p>
      ) : grades.length === 0 ? (
        <EmptyState
          icon={<ListChecks size={40} />}
          title="Aucune note disponible"
          description="Vos notes apparaîtront ici une fois validées par le DAAC."
        />
      ) : (
        <>
          {/* Résumé */}
          <div className="grid grid-cols-2 gap-4 mb-6">
            <div className="bg-white border border-stone-200 rounded-xl shadow-card p-4">
              <p className="font-sans text-xs text-stone-400 mb-1">Moyenne générale</p>
              <p className={`font-display text-3xl font-semibold ${getGradeColor(average)}`}>
                {average.toFixed(2)}
              </p>
              <p className="font-sans text-xs text-stone-400 mt-0.5">/20</p>
            </div>
            <div className="bg-white border border-stone-200 rounded-xl shadow-card p-4">
              <p className="font-sans text-xs text-stone-400 mb-1">Mention</p>
              <p className={`font-display text-xl font-semibold ${getMentionColor(average)}`}>
                {mention}
              </p>
            </div>
          </div>

          {/* Notes par matière */}
          <div className="space-y-4">
            {Array.from(bySubject.entries()).map(([subjectId, subjectGrades]) => {
              const subject = subjects.find(s => s.id === subjectId)
              return (
                <div key={subjectId}
                     className="bg-white border border-stone-200 rounded-xl shadow-card overflow-hidden">
                  <div className="px-4 py-3 border-b border-stone-100 bg-stone-50
                                  flex items-center justify-between">
                    <div>
                      <p className="font-sans text-sm font-medium text-stone-700">
                        {subject?.name ?? '—'}
                      </p>
                      <p className="font-sans text-xs text-stone-400">
                        {subject?.code} · Coeff. {subject?.coefficient}
                      </p>
                    </div>
                  </div>
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-stone-100">
                        <th scope="col" className="px-4 py-2 text-left text-xs font-medium
                                                    text-stone-400 font-sans">
                          Évaluation
                        </th>
                        <th scope="col" className="px-4 py-2 text-center text-xs font-medium
                                                    text-stone-400 font-sans w-24">
                          Note
                        </th>
                        <th scope="col" className="px-4 py-2 text-left text-xs font-medium
                                                    text-stone-400 font-sans">
                          Commentaire
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-50">
                      {subjectGrades.map(g => (
                        <tr key={g.id} className="hover:bg-stone-50/50">
                          <td className="px-4 py-2 font-sans text-sm text-stone-600">
                            {/* Le titre de l'évaluation devrait être résolu via evaluationId */}
                            Évaluation
                          </td>
                          <td className={`px-4 py-2 text-center font-sans text-sm font-medium
                                          ${getGradeColor(g.value)}`}>
                            {g.value !== null ? `${g.value}/20` : 'ABS'}
                          </td>
                          <td className="px-4 py-2 font-sans text-xs text-stone-400">
                            {g.comment || '—'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )
            })}
          </div>
        </>
      )}
    </div>
  )
}
```

---

## 4. `components/student/TranscriptPDF.tsx`

Composant PDF généré avec `@react-pdf/renderer` :

```tsx
// ⚠️ Ce composant doit être chargé dynamiquement avec ssr: false
import {
  Document, Page, Text, View, StyleSheet, Font,
} from '@react-pdf/renderer'
import type { Grade, Subject, UserProfile } from '@/lib/types'
import { computeWeightedAverage, getMention } from '@/lib/utils/grade'

const styles = StyleSheet.create({
  page: {
    padding:    40,
    fontFamily: 'Helvetica',
    fontSize:   10,
    color:      '#1C1917',
  },
  header: {
    marginBottom: 24,
    borderBottom: '1pt solid #E8E5E0',
    paddingBottom: 12,
  },
  title: {
    fontSize:   20,
    fontFamily: 'Helvetica-Bold',
    marginBottom: 4,
  },
  subtitle: { fontSize: 10, color: '#A8A29E' },
  sectionTitle: {
    fontSize:    11,
    fontFamily:  'Helvetica-Bold',
    marginTop:   16,
    marginBottom: 8,
    color:       '#57534E',
  },
  row: {
    flexDirection: 'row',
    borderBottom:  '0.5pt solid #F5F4F2',
    paddingVertical: 5,
    alignItems: 'center',
  },
  colSubject: { flex: 3, paddingRight: 8 },
  colGrade:   { flex: 1, textAlign: 'center' },
  colCoeff:   { flex: 1, textAlign: 'center' },
  summary: {
    marginTop:   20,
    padding:     12,
    backgroundColor: '#FAFAF9',
    borderRadius: 4,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  summaryLabel: { color: '#A8A29E', fontSize: 9 },
  summaryValue: { fontFamily: 'Helvetica-Bold', fontSize: 14, marginTop: 2 },
})

interface TranscriptPDFProps {
  student:  UserProfile
  grades:   Grade[]
  subjects: Subject[]
  year:     string
}

export function TranscriptPDF({ student, grades, subjects, year }: TranscriptPDFProps) {
  const average = computeWeightedAverage(grades, subjects)
  const mention = getMention(average)

  return (
    <Document>
      <Page size="A4" style={styles.page}>

        <View style={styles.header}>
          <Text style={styles.title}>Relevé de notes</Text>
          <Text style={styles.subtitle}>EvalTrack · Année {year}</Text>
          <Text style={{ marginTop: 8, fontFamily: 'Helvetica-Bold' }}>
            {student.displayName}
          </Text>
          <Text style={styles.subtitle}>{student.email}</Text>
        </View>

        <Text style={styles.sectionTitle}>Détail par matière</Text>

        {/* En-têtes */}
        <View style={[styles.row, { backgroundColor: '#F5F4F2' }]}>
          <Text style={[styles.colSubject, { fontFamily: 'Helvetica-Bold' }]}>Matière</Text>
          <Text style={[styles.colGrade,   { fontFamily: 'Helvetica-Bold' }]}>Note</Text>
          <Text style={[styles.colCoeff,   { fontFamily: 'Helvetica-Bold' }]}>Coeff.</Text>
        </View>

        {grades.map(grade => {
          const subject = subjects.find(s => s.id === grade.subjectId)
          return (
            <View key={grade.id} style={styles.row}>
              <Text style={styles.colSubject}>{subject?.name ?? '—'}</Text>
              <Text style={styles.colGrade}>
                {grade.value !== null ? `${grade.value}/20` : 'ABS'}
              </Text>
              <Text style={styles.colCoeff}>{subject?.coefficient ?? '—'}</Text>
            </View>
          )
        })}

        {/* Résumé */}
        <View style={styles.summary}>
          <View>
            <Text style={styles.summaryLabel}>Moyenne générale</Text>
            <Text style={styles.summaryValue}>{average.toFixed(2)}/20</Text>
          </View>
          <View>
            <Text style={styles.summaryLabel}>Mention</Text>
            <Text style={styles.summaryValue}>{mention}</Text>
          </View>
        </View>

        <Text style={{ marginTop: 24, fontSize: 8, color: '#A8A29E' }}>
          Document généré automatiquement — EvalTrack
        </Text>
      </Page>
    </Document>
  )
}
```

---

## 5. `app/(dashboard)/student/transcript/page.tsx`

```tsx
'use client'
import dynamic  from 'next/dynamic'
import { useMemo } from 'react'
import { PDFDownloadLink } from '@react-pdf/renderer'
import { useStudentGrades } from '@/lib/hooks/useStudentGrades'
import { useSubjects }      from '@/lib/hooks/useSubjects'
import { useAuth }          from '@/providers/AuthProvider'
import { PageHeader }       from '@/components/shared/PageHeader'
import { Button }           from '@/components/ui/button'
import { Skeleton }         from '@/components/ui/skeleton'
import { Download }         from 'lucide-react'

// Chargement dynamique obligatoire (ssr: false) pour @react-pdf/renderer
const TranscriptPDF = dynamic(
  () => import('@/components/student/TranscriptPDF').then(m => m.TranscriptPDF),
  { ssr: false, loading: () => <Skeleton className="h-10 w-40" /> }
)

export default function StudentTranscriptPage() {
  const { profile }         = useAuth()
  const { grades, loading } = useStudentGrades()
  const { subjects }        = useSubjects()

  if (!profile) return null

  return (
    <div>
      <PageHeader
        title="Mon relevé de notes"
        subtitle="Téléchargez votre relevé officiel"
        action={
          !loading && grades.length > 0 ? (
            <PDFDownloadLink
              document={
                <TranscriptPDF
                  student={profile}
                  grades={grades}
                  subjects={subjects}
                  year="2024-2025"
                />
              }
              fileName={`releve_${profile.displayName.replace(/\s+/g, '_')}.pdf`}
            >
              {({ loading: pdfLoading }) => (
                <Button
                  disabled={pdfLoading}
                  className="bg-amber-400 hover:bg-amber-500 text-white font-sans gap-2"
                >
                  <Download size={16} />
                  {pdfLoading ? 'Génération…' : 'Télécharger le relevé'}
                </Button>
              )}
            </PDFDownloadLink>
          ) : null
        }
      />

      <div className="bg-white border border-stone-200 rounded-xl shadow-card p-6">
        {loading ? (
          <div className="space-y-3">
            {[...Array(5)].map((_, i) => (
              <Skeleton key={i} className="h-8 w-full" />
            ))}
          </div>
        ) : grades.length === 0 ? (
          <p className="font-sans text-sm text-stone-400 text-center py-8">
            Aucune note validée pour le moment.
          </p>
        ) : (
          <p className="font-sans text-sm text-stone-500">
            {grades.length} note{grades.length > 1 ? 's' : ''} validée{grades.length > 1 ? 's' : ''}.
            Cliquez sur "Télécharger le relevé" pour obtenir votre document PDF.
          </p>
        )}
      </div>
    </div>
  )
}
```

---

## Critères de succès

- L'étudiant voit uniquement les notes avec `status === 'validated'`
- La moyenne pondérée et la mention sont calculées correctement via `lib/utils/grade.ts`
- Le PDF se génère et se télécharge côté client sans erreur de SSR
- `TranscriptPDF` n'est jamais importé directement (toujours via `dynamic()`)
- Un étudiant sans notes voit un `EmptyState` approprié
- Aucune erreur TypeScript