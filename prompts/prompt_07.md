# 07 — Module DAAC : Validation des notes & Notifications

> **Contexte :** Voir `00_regles_et_contexte.md`. Le module enseignant est opérationnel (`06` terminé).  
> **Résultat attendu :** Le DAAC peut voir la file d'attente de validations, valider ou rejeter des évaluations avec motif. Les étudiants et enseignants reçoivent des notifications temps réel.

---

## Ordre d'implémentation

```
fonctions Firestore → hook useNotifications → composant ValidationPanel → page validations
```

---

## 1. `lib/firebase/firestore.ts` — Fonctions validation & notifications

Ajoute dans le fichier centralisé existant :

```ts
import {
  collection, doc, addDoc, updateDoc, getDocs,
  query, where, writeBatch,
} from 'firebase/firestore'
import { db } from './config'
import { COLLECTIONS } from './collections'
import type { Notification } from '@/lib/types'

// ── Notifications ─────────────────────────────────────────────────────────────

export async function createNotification(
  userId:  string,
  payload: Omit<Notification, 'id' | 'userId' | 'read' | 'createdAt'>
): Promise<void> {
  await addDoc(collection(db, COLLECTIONS.NOTIFICATIONS), {
    ...payload,
    userId,
    read:      false,
    createdAt: new Date().toISOString(),
  })
}

export async function notifyStudentsGradePublished(
  evaluationId: string,
  studentIds:   string[]
): Promise<void> {
  await Promise.all(
    studentIds.map(uid =>
      createNotification(uid, {
        title: 'Notes disponibles',
        body:  'Vos notes ont été validées et sont consultables.',
        type:  'grade_published',
        meta:  { evaluationId },
      })
    )
  )
}

// ── Validation ────────────────────────────────────────────────────────────────

export async function validateEvaluation(
  evaluationId: string,
  daacId:       string
): Promise<void> {
  const batch = writeBatch(db)

  batch.update(doc(db, COLLECTIONS.EVALUATIONS, evaluationId), {
    status:      'validated',
    validatedAt: new Date().toISOString(),
    validatedBy: daacId,
  })

  const gradesSnap = await getDocs(
    query(collection(db, COLLECTIONS.GRADES), where('evaluationId', '==', evaluationId))
  )

  const studentIds: string[] = []
  gradesSnap.docs.forEach(d => {
    batch.update(d.ref, {
      status:      'validated',
      validatedAt: new Date().toISOString(),
    })
    studentIds.push(d.data().studentId as string)
  })

  await batch.commit()
  await notifyStudentsGradePublished(evaluationId, studentIds)
}

export async function rejectEvaluation(
  evaluationId: string,
  reason:       string,
  teacherId:    string
): Promise<void> {
  await updateDoc(doc(db, COLLECTIONS.EVALUATIONS, evaluationId), {
    status:         'rejected',
    rejectedReason: reason,
    rejectedAt:     new Date().toISOString(),
  })

  // Notifier l'enseignant
  await createNotification(teacherId, {
    title: 'Notes rejetées',
    body:  `Motif : ${reason}`,
    type:  'grade_rejected',
    meta:  { evaluationId },
  })
}

// ── File d'attente DAAC ───────────────────────────────────────────────────────

export async function getPendingEvaluations(): Promise<Evaluation[]> {
  const snap = await getDocs(
    query(
      collection(db, COLLECTIONS.EVALUATIONS),
      where('status', '==', 'submitted')
    )
  )
  return snap.docs.map(d => ({ id: d.id, ...d.data() } as Evaluation))
}
```

---

## 2. `lib/hooks/useNotifications.ts`

```ts
'use client'
import { useEffect, useState, useCallback } from 'react'
import {
  collection, query, where, orderBy, limit,
  onSnapshot, writeBatch, doc,
} from 'firebase/firestore'
import { db } from '@/lib/firebase/config'
import { COLLECTIONS } from '@/lib/firebase/collections'
import type { Notification } from '@/lib/types'

export function useNotifications(userId: string) {
  const [notifs,  setNotifs]  = useState<Notification[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!userId) return
    const q = query(
      collection(db, COLLECTIONS.NOTIFICATIONS),
      where('userId', '==', userId),
      where('read',   '==', false),
      orderBy('createdAt', 'desc'),
      limit(20)
    )
    const unsub = onSnapshot(q, snap => {
      setNotifs(snap.docs.map(d => ({ id: d.id, ...d.data() } as Notification)))
      setLoading(false)
    })
    return () => unsub()
  }, [userId])

  const markAllRead = useCallback(async () => {
    const batch = writeBatch(db)
    notifs.forEach(n =>
      batch.update(doc(db, COLLECTIONS.NOTIFICATIONS, n.id), { read: true })
    )
    await batch.commit()
  }, [notifs])

  return { notifs, loading, count: notifs.length, markAllRead }
}
```

---

## 3. `components/grades/ValidationPanel.tsx`

Panel d'actions pour valider ou rejeter une évaluation avec motif :

```tsx
'use client'
import { useState }              from 'react'
import { CheckCircle, XCircle }  from 'lucide-react'
import { validateEvaluation, rejectEvaluation } from '@/lib/firebase/firestore'
import { useAuth }               from '@/providers/AuthProvider'
import { Button }                from '@/components/ui/button'
import { Textarea }              from '@/components/ui/textarea'
import { useToast }              from '@/components/ui/use-toast'
import { ConfirmDialog }         from '@/components/shared/ConfirmDialog'
import type { Evaluation }       from '@/lib/types'

interface ValidationPanelProps {
  evaluation: Evaluation
  onDone:     () => void
}

export function ValidationPanel({ evaluation, onDone }: ValidationPanelProps) {
  const { profile }           = useAuth()
  const { toast }             = useToast()
  const [rejectReason, setRejectReason] = useState('')
  const [showReject,   setShowReject]   = useState(false)

  async function handleValidate() {
    if (!profile) return
    try {
      await validateEvaluation(evaluation.id, profile.uid)
      toast({ title: 'Notes validées', description: 'Les étudiants ont été notifiés.' })
      onDone()
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Erreur'
      toast({ title: 'Erreur', description: message, variant: 'destructive' })
    }
  }

  async function handleReject() {
    if (!rejectReason.trim()) {
      toast({ title: 'Motif requis', variant: 'destructive' })
      return
    }
    try {
      await rejectEvaluation(evaluation.id, rejectReason, evaluation.teacherId)
      toast({ title: 'Évaluation rejetée', description: 'L\'enseignant a été notifié.' })
      onDone()
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Erreur'
      toast({ title: 'Erreur', description: message, variant: 'destructive' })
    }
  }

  if (evaluation.status !== 'submitted') return null

  return (
    <div className="bg-white border border-stone-200 rounded-xl shadow-card p-4 space-y-4">
      <p className="font-sans text-sm font-medium text-stone-700">
        Actions de validation
      </p>

      <div className="flex gap-2">
        <ConfirmDialog
          title="Valider les notes"
          description="Les notes seront publiées et les étudiants notifiés. Cette action est irréversible."
          onConfirm={handleValidate}
        >
          <Button className="gap-2 bg-sage-500 hover:bg-sage-600 text-white font-sans">
            <CheckCircle size={16} />
            Valider
          </Button>
        </ConfirmDialog>

        <Button
          variant="ghost"
          onClick={() => setShowReject(!showReject)}
          className="gap-2 text-red-600 hover:bg-red-50 font-sans"
        >
          <XCircle size={16} />
          Rejeter
        </Button>
      </div>

      {showReject && (
        <div className="space-y-2">
          <Textarea
            placeholder="Motif du rejet (obligatoire)…"
            value={rejectReason}
            onChange={e => setRejectReason(e.target.value)}
            className="border-stone-200 font-sans text-sm focus-visible:ring-amber-400/30
                       resize-none"
            rows={3}
          />
          <Button
            onClick={handleReject}
            disabled={!rejectReason.trim()}
            className="bg-red-500 hover:bg-red-600 text-white font-sans font-medium w-full"
          >
            Confirmer le rejet
          </Button>
        </div>
      )}
    </div>
  )
}
```

---

## 4. `app/(dashboard)/daac/validations/page.tsx`

```tsx
'use client'
import { useEffect, useState } from 'react'
import Link                    from 'next/link'
import { getPendingEvaluations } from '@/lib/firebase/firestore'
import { PageHeader }            from '@/components/shared/PageHeader'
import { EmptyState }            from '@/components/shared/EmptyState'
import { StatusBadge }           from '@/components/shared/StatusBadge'
import { CheckSquare }           from 'lucide-react'
import type { Evaluation }       from '@/lib/types'

export default function DAACValidationsPage() {
  const [evaluations, setEvals]   = useState<Evaluation[]>([])
  const [loading,     setLoading] = useState(true)

  function load() {
    setLoading(true)
    getPendingEvaluations()
      .then(setEvals)
      .finally(() => setLoading(false))
  }

  useEffect(() => { load() }, [])

  return (
    <div>
      <PageHeader
        title="Validations en attente"
        subtitle={`${evaluations.length} évaluation${evaluations.length > 1 ? 's' : ''} à traiter`}
      />

      {loading ? (
        <p className="font-sans text-sm text-stone-400">Chargement…</p>
      ) : evaluations.length === 0 ? (
        <EmptyState
          icon={<CheckSquare size={40} />}
          title="Tout est à jour"
          description="Aucune évaluation en attente de validation."
        />
      ) : (
        <div className="space-y-3">
          {evaluations.map(ev => (
            <Link
              key={ev.id}
              href={`/daac/validations/${ev.id}`}
              className="flex items-center justify-between bg-white border border-stone-200
                         rounded-xl shadow-card px-4 py-3 hover:border-amber-200 transition-colors"
            >
              <div>
                <p className="font-display font-semibold text-stone-900 text-sm">
                  {ev.title}
                </p>
                <p className="font-sans text-xs text-stone-400 mt-0.5">
                  {new Date(ev.date).toLocaleDateString('fr-FR')}
                </p>
              </div>
              <StatusBadge status={ev.status} />
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
```

### `app/(dashboard)/daac/validations/[evaluationId]/page.tsx`

- Charge l'évaluation par ID
- Charge les notes via `useGrades(evaluationId)`
- Charge les étudiants de la classe
- Affiche `PageHeader` + `StatusBadge`
- Affiche `GradeTable` avec `isLocked={false}` (lecture seule pour DAAC — ne pas autoriser la modification)
- Affiche `ValidationPanel` en dessous
- Après validation / rejet, redirige vers `/daac/validations`

---

## Critères de succès

- La page validations liste uniquement les évaluations `submitted`
- Valider une évaluation passe l'évaluation et toutes ses notes en `validated`
- Les étudiants concernés reçoivent une notification (visible via la cloche)
- Rejeter envoie une notification à l'enseignant avec le motif
- La cloche affiche le bon compteur en temps réel (via `onSnapshot`)
- Aucune erreur TypeScript