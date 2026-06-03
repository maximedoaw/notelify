# 06 — Module Enseignant : Évaluations & Saisie des notes

> **Contexte :** Voir `00_regles_et_contexte.md`. Le module DAAC est opérationnel (`05` terminé).  
> **Résultat attendu :** L'enseignant peut créer des évaluations, saisir les notes avec auto-save, et soumettre pour validation DAAC.

---

## Ordre d'implémentation

```
schema zod → fonctions Firestore → hook useGrades → composants → pages
```

---

## 1. `lib/schemas/evaluation.schema.ts`

```ts
import { z } from 'zod'

export const CreateEvaluationSchema = z.object({
  title:       z.string().min(2, 'Minimum 2 caractères'),
  type:        z.enum(['devoir', 'examen', 'tp', 'projet']),
  date:        z.string().min(1, 'Date requise'),
  coefficient: z.number().min(0.5).max(10),
  subjectId:   z.string().min(1, 'Matière requise'),
})
export type CreateEvaluationInput = z.infer<typeof CreateEvaluationSchema>
```

---

## 2. `lib/firebase/firestore.ts` — Fonctions enseignant

Ajoute ces fonctions dans le fichier centralisé existant :

```ts
import {
  collection, doc, addDoc, updateDoc, getDocs,
  query, where, serverTimestamp,
} from 'firebase/firestore'
import { db } from './config'
import { COLLECTIONS } from './collections'
import type { Evaluation, Subject } from '@/lib/types'

// ── Évaluations ───────────────────────────────────────────────────────────────

export async function createEvaluation(
  data: Omit<Evaluation, 'id' | 'createdAt' | 'status'>,
  teacherId: string
): Promise<string> {
  const ref = await addDoc(collection(db, COLLECTIONS.EVALUATIONS), {
    ...data,
    teacherId,
    status:    'draft',
    createdAt: serverTimestamp(),
  })
  return ref.id
}

export async function getEvaluationsByTeacher(teacherId: string): Promise<Evaluation[]> {
  const snap = await getDocs(
    query(
      collection(db, COLLECTIONS.EVALUATIONS),
      where('teacherId', '==', teacherId)
    )
  )
  return snap.docs.map(d => ({ id: d.id, ...d.data() } as Evaluation))
}

// ── Notes (initialisation) ────────────────────────────────────────────────────

/**
 * Crée les documents Grade vides pour chaque étudiant de la classe
 * à appeler juste après createEvaluation
 */
export async function initGradesForEvaluation(
  evaluationId: string,
  classId:       string,
  teacherId:     string,
): Promise<void> {
  const studentsSnap = await getDocs(
    query(collection(db, COLLECTIONS.USERS), where('classId', '==', classId))
  )

  const batch = writeBatch(db)
  studentsSnap.docs.forEach(d => {
    const gradeRef = doc(collection(db, COLLECTIONS.GRADES))
    batch.set(gradeRef, {
      evaluationId,
      studentId: d.id,
      teacherId,
      value:     null,
      comment:   '',
      status:    'draft',
      history:   [],
    })
  })
  await batch.commit()
}
```

---

## 3. `lib/utils/grade.ts`

```ts
import type { Grade, Subject } from '@/lib/types'

export function getGradeColor(value: number | null): string {
  if (value === null) return 'text-stone-400'
  if (value >= 14)    return 'text-sage-600 font-medium'
  if (value >= 10)    return 'text-stone-700'
  if (value >= 8)     return 'text-amber-600'
  return 'text-red-600'
}

export function computeWeightedAverage(grades: Grade[], subjects: Subject[]): number {
  let totalCoeff  = 0
  let weightedSum = 0

  for (const grade of grades) {
    if (grade.value === null) continue
    const subject = subjects.find(s => s.id === grade.subjectId)
    if (!subject) continue
    weightedSum += grade.value * subject.coefficient
    totalCoeff  += subject.coefficient
  }

  return totalCoeff > 0
    ? Math.round((weightedSum / totalCoeff) * 100) / 100
    : 0
}

export function getMention(avg: number): string {
  if (avg >= 16) return 'Très bien'
  if (avg >= 14) return 'Bien'
  if (avg >= 12) return 'Assez bien'
  if (avg >= 10) return 'Passable'
  return 'Insuffisant'
}

export function getMentionColor(avg: number): string {
  if (avg >= 14) return 'text-sage-600'
  if (avg >= 10) return 'text-stone-700'
  if (avg >= 8)  return 'text-amber-600'
  return 'text-red-600'
}
```

---

## 4. `lib/hooks/useGrades.ts`

```ts
'use client'
import { useState, useEffect, useCallback } from 'react'
import {
  collection, query, where, onSnapshot,
  doc, writeBatch,
} from 'firebase/firestore'
import { db } from '@/lib/firebase/config'
import { COLLECTIONS } from '@/lib/firebase/collections'
import type { Grade } from '@/lib/types'

interface GradeUpdate {
  gradeId:  string
  value:    number | null
  comment?: string
}

interface UseGradesReturn {
  grades:       Grade[]
  loading:      boolean
  error:        string | null
  saveGrades:   (updates: GradeUpdate[]) => Promise<void>
  submitGrades: (evaluationId: string) => Promise<void>
}

export function useGrades(evaluationId: string): UseGradesReturn {
  const [grades,  setGrades]  = useState<Grade[]>([])
  const [loading, setLoading] = useState(true)
  const [error,   setError]   = useState<string | null>(null)

  useEffect(() => {
    const q = query(
      collection(db, COLLECTIONS.GRADES),
      where('evaluationId', '==', evaluationId)
    )
    const unsub = onSnapshot(
      q,
      snap => {
        setGrades(snap.docs.map(d => ({ id: d.id, ...d.data() } as Grade)))
        setLoading(false)
      },
      err => {
        setError(err.message)
        setLoading(false)
      }
    )
    return () => unsub()
  }, [evaluationId])

  const saveGrades = useCallback(async (updates: GradeUpdate[]): Promise<void> => {
    const batch = writeBatch(db)
    updates.forEach(({ gradeId, value, comment }) => {
      batch.update(doc(db, COLLECTIONS.GRADES, gradeId), {
        value,
        comment: comment ?? '',
        status:  'draft',
      })
    })
    await batch.commit()
  }, [])

  const submitGrades = useCallback(async (evalId: string): Promise<void> => {
    const batch = writeBatch(db)
    const now   = new Date().toISOString()

    grades.forEach(g => {
      batch.update(doc(db, COLLECTIONS.GRADES, g.id), {
        status:      'submitted',
        submittedAt: now,
      })
    })
    batch.update(doc(db, COLLECTIONS.EVALUATIONS, evalId), { status: 'submitted' })

    await batch.commit()
  }, [grades])

  return { grades, loading, error, saveGrades, submitGrades }
}
```

---

## 5. `lib/hooks/useEvaluations.ts`

```ts
'use client'
import { useState, useEffect } from 'react'
import { getEvaluationsByTeacher } from '@/lib/firebase/firestore'
import { useAuth }                 from '@/providers/AuthProvider'
import type { Evaluation }         from '@/lib/types'

export function useEvaluations() {
  const { profile }                 = useAuth()
  const [evaluations, setEvals]     = useState<Evaluation[]>([])
  const [loading,     setLoading]   = useState(true)
  const [error,       setError]     = useState<string | null>(null)
  const [tick,        setTick]      = useState(0)

  useEffect(() => {
    if (!profile?.uid) return
    setLoading(true)
    getEvaluationsByTeacher(profile.uid)
      .then(setEvals)
      .catch(e => setError(e instanceof Error ? e.message : 'Erreur'))
      .finally(() => setLoading(false))
  }, [profile?.uid, tick])

  return { evaluations, loading, error, refresh: () => setTick(t => t + 1) }
}
```

---

## 6. `components/evaluations/EvaluationCard.tsx`

```tsx
import { StatusBadge } from '@/components/shared/StatusBadge'
import { cn }          from '@/lib/utils/cn'
import type { Evaluation } from '@/lib/types'

const TYPE_LABELS: Record<string, string> = {
  devoir: 'Devoir', examen: 'Examen', tp: 'TP', projet: 'Projet',
}

interface EvaluationCardProps {
  evaluation: Evaluation
  onClick:    () => void
}

export function EvaluationCard({ evaluation, onClick }: EvaluationCardProps) {
  return (
    <button
      onClick={onClick}
      className={cn(
        'w-full text-left bg-white border border-stone-200 rounded-xl shadow-card p-4',
        'hover:border-amber-200 hover:shadow-md transition-all',
      )}
    >
      <div className="flex items-start justify-between gap-2 mb-2">
        <h3 className="font-display font-semibold text-stone-900 text-sm leading-tight">
          {evaluation.title}
        </h3>
        <StatusBadge status={evaluation.status} />
      </div>
      <div className="flex items-center gap-3">
        <span className="font-sans text-xs text-stone-400">
          {TYPE_LABELS[evaluation.type]}
        </span>
        <span className="font-sans text-xs text-stone-400">
          Coeff. {evaluation.coefficient}
        </span>
        <span className="font-sans text-xs text-stone-400">
          {new Date(evaluation.date).toLocaleDateString('fr-FR')}
        </span>
      </div>
      {evaluation.rejectedReason && (
        <p className="mt-2 text-xs text-red-600 bg-red-50 px-2 py-1 rounded-md font-sans">
          Rejeté : {evaluation.rejectedReason}
        </p>
      )}
    </button>
  )
}
```

---

## 7. `components/evaluations/CreateEvaluationDialog.tsx`

```tsx
'use client'
import { useState } from 'react'
import { useForm }  from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Plus } from 'lucide-react'
import { createEvaluation, initGradesForEvaluation } from '@/lib/firebase/firestore'
import { CreateEvaluationSchema, type CreateEvaluationInput } from '@/lib/schemas/evaluation.schema'
import { useAuth }    from '@/providers/AuthProvider'
import { useToast }   from '@/components/ui/use-toast'
import { Button }     from '@/components/ui/button'
import { Input }      from '@/components/ui/input'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import type { Subject } from '@/lib/types'

interface CreateEvaluationDialogProps {
  subjects:   Subject[]
  onCreated:  () => void
}

export function CreateEvaluationDialog({ subjects, onCreated }: CreateEvaluationDialogProps) {
  const [open, setOpen] = useState(false)
  const { profile }     = useAuth()
  const { toast }       = useToast()
  const form = useForm<CreateEvaluationInput>({
    resolver: zodResolver(CreateEvaluationSchema),
    defaultValues: { coefficient: 1 },
  })

  async function onSubmit(data: CreateEvaluationInput) {
    if (!profile) return
    const subject = subjects.find(s => s.id === data.subjectId)
    if (!subject) return

    try {
      const evalId = await createEvaluation(
        { ...data, classId: subject.classId },
        profile.uid
      )
      await initGradesForEvaluation(evalId, subject.classId, profile.uid)
      toast({ title: 'Évaluation créée', description: 'Les notes sont prêtes à être saisies.' })
      form.reset()
      setOpen(false)
      onCreated()
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Erreur'
      toast({ title: 'Erreur', description: message, variant: 'destructive' })
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="bg-amber-400 hover:bg-amber-500 text-white font-sans font-medium gap-2">
          <Plus size={16} />Nouvelle évaluation
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="font-display font-semibold text-stone-900">
            Créer une évaluation
          </DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">

            <FormField control={form.control} name="title" render={({ field }) => (
              <FormItem>
                <FormLabel>Titre</FormLabel>
                <FormControl>
                  <Input {...field} placeholder="Devoir sur les algorithmes"
                         className="border-stone-200 focus-visible:ring-amber-400/30" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )} />

            <div className="grid grid-cols-2 gap-4">
              <FormField control={form.control} name="type" render={({ field }) => (
                <FormItem>
                  <FormLabel>Type</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger className="border-stone-200">
                        <SelectValue placeholder="Type" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="devoir">Devoir</SelectItem>
                      <SelectItem value="examen">Examen</SelectItem>
                      <SelectItem value="tp">TP</SelectItem>
                      <SelectItem value="projet">Projet</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )} />

              <FormField control={form.control} name="coefficient" render={({ field }) => (
                <FormItem>
                  <FormLabel>Coefficient</FormLabel>
                  <FormControl>
                    <Input
                      type="number" min={0.5} max={10} step={0.5}
                      {...field}
                      onChange={e => field.onChange(parseFloat(e.target.value))}
                      className="border-stone-200 focus-visible:ring-amber-400/30"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )} />
            </div>

            <FormField control={form.control} name="date" render={({ field }) => (
              <FormItem>
                <FormLabel>Date</FormLabel>
                <FormControl>
                  <Input type="date" {...field}
                         className="border-stone-200 focus-visible:ring-amber-400/30" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )} />

            <FormField control={form.control} name="subjectId" render={({ field }) => (
              <FormItem>
                <FormLabel>Matière</FormLabel>
                <Select onValueChange={field.onChange} defaultValue={field.value}>
                  <FormControl>
                    <SelectTrigger className="border-stone-200">
                      <SelectValue placeholder="Sélectionner une matière" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {subjects.map(s => (
                      <SelectItem key={s.id} value={s.id}>{s.name} ({s.code})</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )} />

            <Button type="submit" disabled={form.formState.isSubmitting}
                    className="w-full bg-amber-400 hover:bg-amber-500 text-white font-sans">
              {form.formState.isSubmitting ? 'Création…' : 'Créer'}
            </Button>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}
```

---

## 8. `components/grades/GradeTable.tsx`

```tsx
'use client'
import { useState, useCallback } from 'react'
import { useDebouncedCallback }  from 'use-debounce'
import { useGrades }             from '@/lib/hooks/useGrades'
import { getGradeColor }         from '@/lib/utils/grade'
import { ConfirmDialog }         from '@/components/shared/ConfirmDialog'
import { Input }                 from '@/components/ui/input'
import { Button }                from '@/components/ui/button'
import { useToast }              from '@/components/ui/use-toast'
import { cn }                    from '@/lib/utils/cn'
import type { UserProfile }      from '@/lib/types'

interface GradeTableProps {
  evaluationId: string
  students:     UserProfile[]
  isLocked:     boolean   // true si status === 'validated'
}

export function GradeTable({ evaluationId, students, isLocked }: GradeTableProps) {
  const { grades, loading, saveGrades, submitGrades } = useGrades(evaluationId)
  const { toast }                                     = useToast()
  const [localValues, setLocalValues]                 = useState<Record<string, number | null>>({})

  const autoSave = useDebouncedCallback(async (updates) => {
    try {
      await saveGrades(updates)
    } catch {
      toast({ title: 'Erreur de sauvegarde', variant: 'destructive' })
    }
  }, 800)

  const handleChange = useCallback((gradeId: string, raw: string) => {
    const parsed = raw === '' ? null : parseFloat(raw)
    const value  = parsed !== null && (parsed < 0 || parsed > 20) ? null : parsed
    setLocalValues(prev => ({ ...prev, [gradeId]: value }))
    autoSave([{ gradeId, value }])
  }, [autoSave])

  async function handleSubmit() {
    try {
      await submitGrades(evaluationId)
      toast({ title: 'Notes soumises', description: 'En attente de validation DAAC.' })
    } catch {
      toast({ title: 'Erreur', variant: 'destructive' })
    }
  }

  if (loading) return <GradeTableSkeleton />

  return (
    <div className="bg-white border border-stone-200 rounded-xl shadow-card overflow-hidden">
      <table className="w-full">
        <thead>
          <tr className="border-b border-stone-200 bg-stone-50">
            <th scope="col" className="px-4 py-3 text-left text-xs font-medium
                                       text-stone-400 font-sans uppercase tracking-wide">
              Étudiant
            </th>
            <th scope="col" className="px-4 py-3 text-center text-xs font-medium
                                       text-stone-400 font-sans uppercase tracking-wide w-28">
              Note /20
            </th>
            <th scope="col" className="px-4 py-3 text-left text-xs font-medium
                                       text-stone-400 font-sans uppercase tracking-wide">
              Commentaire
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-stone-100">
          {grades.map(grade => {
            const student      = students.find(s => s.uid === grade.studentId)
            const currentValue = localValues[grade.id] ?? grade.value

            return (
              <tr key={grade.id} className="hover:bg-stone-50/50 transition-colors">
                <td className="px-4 py-3 font-sans text-sm text-stone-700">
                  {student?.displayName ?? '—'}
                </td>
                <td className="px-4 py-3 text-center">
                  <Input
                    type="number" min={0} max={20} step={0.25}
                    value={currentValue ?? ''}
                    onChange={e => handleChange(grade.id, e.target.value)}
                    disabled={isLocked}
                    placeholder="—"
                    className={cn(
                      'w-20 text-center font-sans text-sm mx-auto',
                      'border-stone-200 focus-visible:ring-amber-400/30',
                      getGradeColor(currentValue)
                    )}
                  />
                </td>
                <td className="px-4 py-3">
                  <Input
                    value={grade.comment ?? ''}
                    onChange={e =>
                      autoSave([{ gradeId: grade.id, value: currentValue, comment: e.target.value }])
                    }
                    disabled={isLocked}
                    placeholder="Optionnel…"
                    className="border-stone-200 font-sans text-sm
                               focus-visible:ring-amber-400/30 text-stone-600"
                  />
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>

      {!isLocked && (
        <div className="px-4 py-3 border-t border-stone-200 flex justify-end gap-2">
          <ConfirmDialog
            title="Soumettre les notes"
            description="Les notes seront envoyées au DAAC pour validation. Vous ne pourrez plus les modifier."
            onConfirm={handleSubmit}
          >
            <Button className="bg-amber-400 hover:bg-amber-500 text-white font-sans">
              Soumettre pour validation
            </Button>
          </ConfirmDialog>
        </div>
      )}
    </div>
  )
}

function GradeTableSkeleton() {
  return (
    <div className="bg-white border border-stone-200 rounded-xl shadow-card overflow-hidden">
      {[...Array(5)].map((_, i) => (
        <div key={i} className="px-4 py-3 border-b border-stone-100 flex gap-4">
          <div className="h-4 bg-stone-100 rounded w-40 animate-pulse" />
          <div className="h-4 bg-stone-100 rounded w-16 animate-pulse" />
          <div className="h-4 bg-stone-100 rounded w-32 animate-pulse" />
        </div>
      ))}
    </div>
  )
}
```

---

## 9. Pages enseignant

### `app/(dashboard)/teacher/evaluations/page.tsx`

- `PageHeader` + `CreateEvaluationDialog`
- Liste des évaluations en grille via `useEvaluations()` + `EvaluationCard`
- Clic sur une card navigue vers `/teacher/grades/[evaluationId]`

### `app/(dashboard)/teacher/grades/[evaluationId]/page.tsx`

- Récupère l'évaluation depuis Firestore par ID
- Récupère les étudiants de la classe de l'évaluation
- Affiche `PageHeader` avec le titre de l'évaluation + `StatusBadge`
- Affiche `GradeTable` avec `isLocked={evaluation.status === 'validated'}`

---

## Critères de succès

- L'enseignant crée une évaluation ; les documents Grade vides sont créés automatiquement pour chaque étudiant de la classe
- La saisie d'une note se sauvegarde automatiquement après 800ms sans action
- Les notes hors [0, 20] sont refusées silencieusement (valeur = null)
- Le bouton "Soumettre" nécessite confirmation et passe le statut à `submitted`
- Une évaluation `validated` affiche la table en lecture seule
- Aucune erreur TypeScript