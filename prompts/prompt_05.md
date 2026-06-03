# 05 — Module DAAC : Gestion académique (Classes, Matières, Inscriptions)

> **Contexte :** Voir `00_regles_et_contexte.md`. Le module DSI est opérationnel (`04` terminé).  
> **Résultat attendu :** Le DAAC peut créer/gérer des classes, créer/affecter des matières à des enseignants, et inscrire des étudiants dans une classe.

---

## Ordre d'implémentation

```
schemas zod → fonctions Firestore → hooks → composants → pages
```

---

## 1. Schemas Zod

### `lib/schemas/class.schema.ts`

```ts
import { z } from 'zod'

export const CreateClassSchema = z.object({
  name:  z.string().min(2, 'Minimum 2 caractères'),
  level: z.string().min(1, 'Niveau requis'),
  year:  z.string().min(4, 'Année académique requise'),
})
export type CreateClassInput = z.infer<typeof CreateClassSchema>
```

### `lib/schemas/subject.schema.ts`

```ts
import { z } from 'zod'

export const CreateSubjectSchema = z.object({
  name:        z.string().min(2, 'Minimum 2 caractères'),
  code:        z.string().min(2, 'Code requis'),
  coefficient: z.number().min(0.5).max(10),
  classId:     z.string().min(1, 'Classe requise'),
  teacherId:   z.string().min(1, 'Enseignant requis'),
})
export type CreateSubjectInput = z.infer<typeof CreateSubjectSchema>
```

---

## 2. `lib/firebase/firestore.ts` — Fonctions DAAC

Ajoute ces fonctions dans le fichier centralisé existant :

```ts
import {
  collection, doc, addDoc, updateDoc, getDocs,
  query, where, writeBatch, arrayUnion, serverTimestamp,
} from 'firebase/firestore'
import { db } from './config'
import { COLLECTIONS } from './collections'
import type { Class, Subject } from '@/lib/types'

// ── Classes ───────────────────────────────────────────────────────────────────

export async function createClass(
  data: Omit<Class, 'id' | 'studentIds'>
): Promise<string> {
  const ref = await addDoc(collection(db, COLLECTIONS.CLASSES), {
    ...data,
    studentIds: [],
    createdAt:  serverTimestamp(),
  })
  return ref.id
}

export async function getAllClasses(): Promise<Class[]> {
  const snap = await getDocs(collection(db, COLLECTIONS.CLASSES))
  return snap.docs.map(d => ({ id: d.id, ...d.data() } as Class))
}

export async function enrollStudent(classId: string, studentId: string): Promise<void> {
  const batch = writeBatch(db)
  batch.update(doc(db, COLLECTIONS.CLASSES, classId), {
    studentIds: arrayUnion(studentId),
  })
  batch.update(doc(db, COLLECTIONS.USERS, studentId), { classId })
  await batch.commit()
}

// ── Matières ──────────────────────────────────────────────────────────────────

export async function createSubject(
  data: Omit<Subject, 'id'>
): Promise<string> {
  const ref = await addDoc(collection(db, COLLECTIONS.SUBJECTS), {
    ...data,
    createdAt: serverTimestamp(),
  })
  return ref.id
}

export async function getSubjectsByClass(classId: string): Promise<Subject[]> {
  const snap = await getDocs(
    query(collection(db, COLLECTIONS.SUBJECTS), where('classId', '==', classId))
  )
  return snap.docs.map(d => ({ id: d.id, ...d.data() } as Subject))
}

export async function getAllSubjects(): Promise<Subject[]> {
  const snap = await getDocs(collection(db, COLLECTIONS.SUBJECTS))
  return snap.docs.map(d => ({ id: d.id, ...d.data() } as Subject))
}
```

---

## 3. Hooks

### `lib/hooks/useClasses.ts`

```ts
'use client'
import { useState, useEffect } from 'react'
import { getAllClasses } from '@/lib/firebase/firestore'
import type { Class } from '@/lib/types'

export function useClasses() {
  const [classes, setClasses] = useState<Class[]>([])
  const [loading, setLoading] = useState(true)
  const [error,   setError]   = useState<string | null>(null)
  const [tick,    setTick]    = useState(0)

  useEffect(() => {
    setLoading(true)
    getAllClasses()
      .then(setClasses)
      .catch(e => setError(e instanceof Error ? e.message : 'Erreur'))
      .finally(() => setLoading(false))
  }, [tick])

  return { classes, loading, error, refresh: () => setTick(t => t + 1) }
}
```

### `lib/hooks/useSubjects.ts`

```ts
'use client'
import { useState, useEffect } from 'react'
import { getAllSubjects } from '@/lib/firebase/firestore'
import type { Subject } from '@/lib/types'

export function useSubjects() {
  const [subjects, setSubjects] = useState<Subject[]>([])
  const [loading,  setLoading]  = useState(true)
  const [error,    setError]    = useState<string | null>(null)
  const [tick,     setTick]     = useState(0)

  useEffect(() => {
    setLoading(true)
    getAllSubjects()
      .then(setSubjects)
      .catch(e => setError(e instanceof Error ? e.message : 'Erreur'))
      .finally(() => setLoading(false))
  }, [tick])

  return { subjects, loading, error, refresh: () => setTick(t => t + 1) }
}
```

---

## 4. Composants

### `components/classes/ClassCard.tsx`

```tsx
import { Users } from 'lucide-react'
import type { Class } from '@/lib/types'

interface ClassCardProps {
  classe:  Class
  action?: React.ReactNode
}

export function ClassCard({ classe, action }: ClassCardProps) {
  return (
    <div className="bg-white border border-stone-200 rounded-xl shadow-card p-4
                    flex items-start justify-between">
      <div>
        <h3 className="font-display font-semibold text-stone-900 text-sm">
          {classe.name}
        </h3>
        <p className="font-sans text-xs text-stone-400 mt-0.5">
          {classe.level} — {classe.year}
        </p>
        <div className="flex items-center gap-1 mt-2">
          <Users size={12} className="text-stone-400" />
          <span className="font-sans text-xs text-stone-500">
            {classe.studentIds.length} étudiant{classe.studentIds.length > 1 ? 's' : ''}
          </span>
        </div>
      </div>
      {action}
    </div>
  )
}
```

### `components/classes/EnrollStudentDialog.tsx`

Dialog pour inscrire un étudiant dans une classe :

```tsx
'use client'
import { useState } from 'react'
import { useForm }  from 'react-hook-form'
import { z }        from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { enrollStudent } from '@/lib/firebase/firestore'
import { Button } from '@/components/ui/button'
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger,
} from '@/components/ui/dialog'
import {
  Form, FormControl, FormField, FormItem, FormLabel, FormMessage,
} from '@/components/ui/form'
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select'
import { useToast } from '@/components/ui/use-toast'
import type { UserProfile } from '@/lib/types'

const EnrollSchema = z.object({ studentId: z.string().min(1, 'Étudiant requis') })
type EnrollInput   = z.infer<typeof EnrollSchema>

interface EnrollStudentDialogProps {
  classId:   string
  students:  UserProfile[]   // étudiants sans classe
  onEnrolled: () => void
}

export function EnrollStudentDialog({ classId, students, onEnrolled }: EnrollStudentDialogProps) {
  const [open, setOpen] = useState(false)
  const { toast }       = useToast()
  const form = useForm<EnrollInput>({ resolver: zodResolver(EnrollSchema) })

  async function onSubmit({ studentId }: EnrollInput) {
    try {
      await enrollStudent(classId, studentId)
      toast({ title: 'Étudiant inscrit' })
      form.reset()
      setOpen(false)
      onEnrolled()
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Erreur'
      toast({ title: 'Erreur', description: message, variant: 'destructive' })
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="sm"
                className="font-sans text-xs text-stone-500 hover:text-stone-700">
          + Inscrire
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle className="font-display font-semibold text-stone-900">
            Inscrire un étudiant
          </DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField control={form.control} name="studentId" render={({ field }) => (
              <FormItem>
                <FormLabel>Étudiant</FormLabel>
                <Select onValueChange={field.onChange} defaultValue={field.value}>
                  <FormControl>
                    <SelectTrigger className="border-stone-200">
                      <SelectValue placeholder="Sélectionner un étudiant" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {students.map(s => (
                      <SelectItem key={s.uid} value={s.uid}>{s.displayName}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )} />
            <Button type="submit" disabled={form.formState.isSubmitting}
                    className="w-full bg-amber-400 hover:bg-amber-500 text-white font-sans">
              {form.formState.isSubmitting ? 'Inscription…' : 'Inscrire'}
            </Button>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}
```

---

## 5. Pages DAAC

### `app/(dashboard)/daac/classes/page.tsx`

```tsx
'use client'
import { useForm }     from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Plus }        from 'lucide-react'
import { useClasses }  from '@/lib/hooks/useClasses'
import { useUsers }    from '@/lib/hooks/useUsers'
import { createClass } from '@/lib/firebase/firestore'
import { CreateClassSchema, type CreateClassInput } from '@/lib/schemas/class.schema'
import { ClassCard }           from '@/components/classes/ClassCard'
import { EnrollStudentDialog } from '@/components/classes/EnrollStudentDialog'
import { PageHeader }          from '@/components/shared/PageHeader'
import { EmptyState }          from '@/components/shared/EmptyState'
import { Button }              from '@/components/ui/button'
import { Input }               from '@/components/ui/input'
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger,
} from '@/components/ui/dialog'
import {
  Form, FormControl, FormField, FormItem, FormLabel, FormMessage,
} from '@/components/ui/form'
import { useToast } from '@/components/ui/use-toast'
import { BookOpen } from 'lucide-react'
import { useState }  from 'react'

export default function DAACClassesPage() {
  const { classes, loading, refresh } = useClasses()
  const { users }                     = useUsers()
  const { toast }                     = useToast()
  const [open, setOpen]               = useState(false)

  const form = useForm<CreateClassInput>({ resolver: zodResolver(CreateClassSchema) })

  const unassignedStudents = users.filter(u => u.role === 'student' && !u.classId)

  async function onSubmit(data: CreateClassInput) {
    try {
      await createClass({ ...data, year: data.year })
      toast({ title: 'Classe créée' })
      form.reset()
      setOpen(false)
      refresh()
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Erreur'
      toast({ title: 'Erreur', description: message, variant: 'destructive' })
    }
  }

  const CreateButton = (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="bg-amber-400 hover:bg-amber-500 text-white font-sans font-medium gap-2">
          <Plus size={16} />Nouvelle classe
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle className="font-display font-semibold text-stone-900">
            Créer une classe
          </DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            {(['name', 'level', 'year'] as const).map(field => (
              <FormField key={field} control={form.control} name={field} render={({ field: f }) => (
                <FormItem>
                  <FormLabel className="capitalize">{field === 'name' ? 'Nom' : field === 'level' ? 'Niveau' : 'Année académique'}</FormLabel>
                  <FormControl>
                    <Input {...f} placeholder={field === 'year' ? '2024-2025' : ''}
                           className="border-stone-200 focus-visible:ring-amber-400/30" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )} />
            ))}
            <Button type="submit" disabled={form.formState.isSubmitting}
                    className="w-full bg-amber-400 hover:bg-amber-500 text-white font-sans">
              {form.formState.isSubmitting ? 'Création…' : 'Créer'}
            </Button>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )

  return (
    <div>
      <PageHeader title="Classes" subtitle="Gestion des promotions" action={CreateButton} />

      {loading ? (
        <p className="font-sans text-sm text-stone-400">Chargement…</p>
      ) : classes.length === 0 ? (
        <EmptyState icon={<BookOpen size={40} />} title="Aucune classe"
                    description="Créez la première classe pour commencer." />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {classes.map(c => (
            <ClassCard key={c.id} classe={c} action={
              <EnrollStudentDialog classId={c.id}
                                   students={unassignedStudents}
                                   onEnrolled={refresh} />
            } />
          ))}
        </div>
      )}
    </div>
  )
}
```

### `app/(dashboard)/daac/subjects/page.tsx`

Implémente cette page selon le même pattern que `classes/page.tsx` :

- `PageHeader` titre "Matières" + bouton "Nouvelle matière" qui ouvre un `Dialog`
- Le dialog utilise `CreateSubjectSchema` : champs `name`, `code`, `coefficient` (number input), `classId` (Select depuis `useClasses`), `teacherId` (Select filtré sur `users.role === 'teacher'`)
- Liste des matières en table : colonnes Nom, Code, Coefficient, Classe, Enseignant
- Appelle `createSubject()` de `lib/firebase/firestore.ts`
- `EmptyState` si la liste est vide

---

## Critères de succès

- DAAC peut créer une classe et la voir immédiatement dans la grille
- DAAC peut inscrire un étudiant dans une classe ; l'étudiant disparaît de la liste "sans classe"
- DAAC peut créer une matière avec son coefficient et son enseignant référent
- Validation zod bloque la soumission si un champ requis est manquant
- Aucune erreur TypeScript