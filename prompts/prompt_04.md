# 04 — Module DSI : Gestion des comptes utilisateurs

> **Contexte :** Voir `00_regles_et_contexte.md`. Le layout dashboard est en place (`03` terminé).  
> **Résultat attendu :** Le DSI peut créer des comptes (DSI, DAAC, enseignant, étudiant), lister tous les utilisateurs, et activer / désactiver des comptes.

---

## Ordre d'implémentation

```
type (déjà fait) → schema zod → API route → fonctions Firestore → hook → composants → page
```

---

## 1. `lib/schemas/user.schema.ts`

```ts
import { z } from 'zod'

export const CreateUserSchema = z.object({
  email:       z.string().email('Email invalide'),
  displayName: z.string().min(2, 'Nom minimum 2 caractères'),
  role:        z.enum(['dsi', 'daac', 'teacher', 'student']),
  classId:     z.string().optional(),
  password:    z.string().min(8, 'Minimum 8 caractères'),
}).refine(
  data => data.role !== 'student' || !!data.classId,
  { message: 'Classe requise pour un étudiant', path: ['classId'] }
)

export type CreateUserInput = z.infer<typeof CreateUserSchema>
```

---

## 2. `app/api/admin/create-user/route.ts`

⚠️ Nécessite `firebase-admin` : installe-le si absent (`npm install firebase-admin`).

```ts
import { NextRequest, NextResponse } from 'next/server'
import { initializeApp, getApps, cert } from 'firebase-admin/app'
import { getAuth }      from 'firebase-admin/auth'
import { getFirestore } from 'firebase-admin/firestore'
import { CreateUserSchema } from '@/lib/schemas/user.schema'

if (!getApps().length) {
  initializeApp({
    credential: cert({
      projectId:   process.env.FIREBASE_ADMIN_PROJECT_ID!,
      clientEmail: process.env.FIREBASE_ADMIN_CLIENT_EMAIL!,
      privateKey:  process.env.FIREBASE_ADMIN_PRIVATE_KEY!.replace(/\\n/g, '\n'),
    }),
  })
}

export async function POST(request: NextRequest) {
  const body   = await request.json()
  const parsed = CreateUserSchema.safeParse(body)

  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 })
  }

  const { email, password, displayName, role, classId } = parsed.data

  try {
    const userRecord = await getAuth().createUser({ email, password, displayName })

    await getFirestore().collection('users').doc(userRecord.uid).set({
      uid:         userRecord.uid,
      email,
      displayName,
      role,
      classId:     classId ?? null,
      active:      true,
      createdAt:   new Date().toISOString(),
    })

    return NextResponse.json({ uid: userRecord.uid }, { status: 201 })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Erreur serveur'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
```

---

## 3. `lib/firebase/firestore.ts` — Fonctions DSI

Ajoute ces fonctions dans le fichier centralisé (crée-le s'il n'existe pas encore) :

```ts
import {
  collection, doc, getDocs, updateDoc,
  query, orderBy,
} from 'firebase/firestore'
import { db } from './config'
import { COLLECTIONS } from './collections'
import type { UserProfile } from '@/lib/types'

export async function getAllUsers(): Promise<UserProfile[]> {
  const snap = await getDocs(
    query(collection(db, COLLECTIONS.USERS), orderBy('createdAt', 'desc'))
  )
  return snap.docs.map(d => ({ id: d.id, ...d.data() } as UserProfile))
}

export async function setUserActive(uid: string, active: boolean): Promise<void> {
  await updateDoc(doc(db, COLLECTIONS.USERS, uid), { active })
}
```

---

## 4. `lib/hooks/useUsers.ts`

```ts
'use client'
import { useState, useEffect } from 'react'
import { getAllUsers } from '@/lib/firebase/firestore'
import type { UserProfile } from '@/lib/types'

interface UseUsersReturn {
  users:   UserProfile[]
  loading: boolean
  error:   string | null
  refresh: () => void
}

export function useUsers(): UseUsersReturn {
  const [users,   setUsers]   = useState<UserProfile[]>([])
  const [loading, setLoading] = useState(true)
  const [error,   setError]   = useState<string | null>(null)
  const [tick,    setTick]    = useState(0)

  useEffect(() => {
    setLoading(true)
    getAllUsers()
      .then(setUsers)
      .catch(e => setError(e instanceof Error ? e.message : 'Erreur'))
      .finally(() => setLoading(false))
  }, [tick])

  return { users, loading, error, refresh: () => setTick(t => t + 1) }
}
```

---

## 5. `components/shared/StatusBadge.tsx`

```tsx
import { cn } from '@/lib/utils/cn'
import type { EvaluationStatus } from '@/lib/types'

const BADGE_CONFIG: Record<EvaluationStatus, { label: string; className: string }> = {
  draft:     { label: 'Brouillon',  className: 'bg-stone-100 text-stone-600'  },
  open:      { label: 'Ouvert',     className: 'bg-amber-100 text-amber-700'  },
  submitted: { label: 'En attente', className: 'bg-amber-100 text-amber-700'  },
  validated: { label: 'Validé',     className: 'bg-sage-100 text-sage-700'    },
  rejected:  { label: 'Rejeté',     className: 'bg-red-100 text-red-600'      },
}

interface StatusBadgeProps {
  status:     EvaluationStatus
  className?: string
}

export function StatusBadge({ status, className }: StatusBadgeProps) {
  const config = BADGE_CONFIG[status]
  return (
    <span
      role="status"
      className={cn(
        'inline-flex items-center px-2 py-0.5 rounded-full',
        'text-xs font-medium font-sans',
        config.className,
        className
      )}
    >
      {config.label}
    </span>
  )
}
```

---

## 6. `components/shared/EmptyState.tsx`

```tsx
interface EmptyStateProps {
  icon:        React.ReactNode
  title:       string
  description: string
  action?:     React.ReactNode
}

export function EmptyState({ icon, title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <div className="text-stone-300 mb-4">{icon}</div>
      <h3 className="font-display text-base font-medium text-stone-700 mb-1">{title}</h3>
      <p className="font-sans text-sm text-stone-400 max-w-xs mb-4">{description}</p>
      {action}
    </div>
  )
}
```

---

## 7. `components/shared/ConfirmDialog.tsx`

Wrapper Dialog shadcn pour les actions destructives / irréversibles :

```tsx
'use client'
import {
  Dialog, DialogContent, DialogDescription,
  DialogHeader, DialogTitle, DialogTrigger, DialogFooter,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { useState } from 'react'

interface ConfirmDialogProps {
  title:       string
  description: string
  onConfirm:   () => void | Promise<void>
  children:    React.ReactNode   // trigger
}

export function ConfirmDialog({ title, description, onConfirm, children }: ConfirmDialogProps) {
  const [open,    setOpen]    = useState(false)
  const [loading, setLoading] = useState(false)

  async function handleConfirm() {
    setLoading(true)
    try {
      await onConfirm()
      setOpen(false)
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle className="font-display font-semibold text-stone-900">
            {title}
          </DialogTitle>
          <DialogDescription className="font-sans text-sm text-stone-500">
            {description}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter className="gap-2">
          <Button
            variant="ghost"
            onClick={() => setOpen(false)}
            className="font-sans text-stone-600"
          >
            Annuler
          </Button>
          <Button
            onClick={handleConfirm}
            disabled={loading}
            className="bg-amber-400 hover:bg-amber-500 text-white font-sans"
          >
            {loading ? 'En cours…' : 'Confirmer'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
```

---

## 8. `components/users/CreateUserDialog.tsx`

Dialog de création d'un compte utilisateur :

```tsx
'use client'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Plus } from 'lucide-react'
import { CreateUserSchema, type CreateUserInput } from '@/lib/schemas/user.schema'
import { Button } from '@/components/ui/button'
import { Input }  from '@/components/ui/input'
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

interface CreateUserDialogProps {
  onCreated: () => void
  classes:   { id: string; name: string }[]
}

export function CreateUserDialog({ onCreated, classes }: CreateUserDialogProps) {
  const [open, setOpen] = useState(false)
  const { toast }       = useToast()
  const form = useForm<CreateUserInput>({ resolver: zodResolver(CreateUserSchema) })

  const role = form.watch('role')

  async function onSubmit(data: CreateUserInput) {
    try {
      const res = await fetch('/api/admin/create-user', {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify(data),
      })
      if (!res.ok) {
        const err = await res.json()
        throw new Error(err.error ?? 'Erreur serveur')
      }
      toast({ title: 'Compte créé', description: `${data.displayName} a été ajouté.` })
      form.reset()
      setOpen(false)
      onCreated()
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Erreur inconnue'
      toast({ title: 'Erreur', description: message, variant: 'destructive' })
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="bg-amber-400 hover:bg-amber-500 text-white font-sans font-medium gap-2">
          <Plus size={16} />
          Nouveau compte
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="font-display font-semibold text-stone-900">
            Créer un compte
          </DialogTitle>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">

            <FormField control={form.control} name="displayName" render={({ field }) => (
              <FormItem>
                <FormLabel>Nom complet</FormLabel>
                <FormControl>
                  <Input {...field} placeholder="Jean Dupont"
                         className="border-stone-200 focus-visible:ring-amber-400/30" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )} />

            <FormField control={form.control} name="email" render={({ field }) => (
              <FormItem>
                <FormLabel>Email</FormLabel>
                <FormControl>
                  <Input {...field} type="email" placeholder="jean@etablissement.cm"
                         className="border-stone-200 focus-visible:ring-amber-400/30" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )} />

            <FormField control={form.control} name="password" render={({ field }) => (
              <FormItem>
                <FormLabel>Mot de passe provisoire</FormLabel>
                <FormControl>
                  <Input {...field} type="password"
                         className="border-stone-200 focus-visible:ring-amber-400/30" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )} />

            <FormField control={form.control} name="role" render={({ field }) => (
              <FormItem>
                <FormLabel>Rôle</FormLabel>
                <Select onValueChange={field.onChange} defaultValue={field.value}>
                  <FormControl>
                    <SelectTrigger className="border-stone-200">
                      <SelectValue placeholder="Sélectionner un rôle" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="dsi">DSI</SelectItem>
                    <SelectItem value="daac">DAAC</SelectItem>
                    <SelectItem value="teacher">Enseignant</SelectItem>
                    <SelectItem value="student">Étudiant</SelectItem>
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )} />

            {role === 'student' && (
              <FormField control={form.control} name="classId" render={({ field }) => (
                <FormItem>
                  <FormLabel>Classe</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger className="border-stone-200">
                        <SelectValue placeholder="Sélectionner une classe" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {classes.map(c => (
                        <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )} />
            )}

            <Button
              type="submit"
              disabled={form.formState.isSubmitting}
              className="w-full bg-amber-400 hover:bg-amber-500 text-white font-sans"
            >
              {form.formState.isSubmitting ? 'Création…' : 'Créer le compte'}
            </Button>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}
```

---

## 9. `app/(dashboard)/dsi/users/page.tsx`

```tsx
'use client'
import { useUsers }          from '@/lib/hooks/useUsers'
import { setUserActive }     from '@/lib/firebase/firestore'
import { CreateUserDialog }  from '@/components/users/CreateUserDialog'
import { PageHeader }        from '@/components/shared/PageHeader'
import { EmptyState }        from '@/components/shared/EmptyState'
import { ConfirmDialog }     from '@/components/shared/ConfirmDialog'
import { Button }            from '@/components/ui/button'
import { useToast }          from '@/components/ui/use-toast'
import { Users }             from 'lucide-react'

export default function DSIUsersPage() {
  const { users, loading, refresh } = useUsers()
  const { toast }                   = useToast()

  async function handleToggle(uid: string, currentlyActive: boolean) {
    try {
      await setUserActive(uid, !currentlyActive)
      toast({
        title: currentlyActive ? 'Compte désactivé' : 'Compte activé',
      })
      refresh()
    } catch {
      toast({ title: 'Erreur', variant: 'destructive' })
    }
  }

  return (
    <div>
      <PageHeader
        title="Utilisateurs"
        subtitle="Gestion des comptes de la plateforme"
        action={<CreateUserDialog onCreated={refresh} classes={[]} />}
      />

      {loading ? (
        <p className="font-sans text-sm text-stone-400">Chargement…</p>
      ) : users.length === 0 ? (
        <EmptyState
          icon={<Users size={40} />}
          title="Aucun utilisateur"
          description="Créez le premier compte pour commencer."
        />
      ) : (
        <div className="bg-white border border-stone-200 rounded-xl shadow-card overflow-hidden">
          <table className="w-full">
            <thead>
              <tr className="border-b border-stone-200 bg-stone-50">
                <th scope="col" className="px-4 py-3 text-left text-xs font-medium
                                           text-stone-400 font-sans uppercase tracking-wide">
                  Nom
                </th>
                <th scope="col" className="px-4 py-3 text-left text-xs font-medium
                                           text-stone-400 font-sans uppercase tracking-wide">
                  Email
                </th>
                <th scope="col" className="px-4 py-3 text-left text-xs font-medium
                                           text-stone-400 font-sans uppercase tracking-wide">
                  Rôle
                </th>
                <th scope="col" className="px-4 py-3 text-left text-xs font-medium
                                           text-stone-400 font-sans uppercase tracking-wide">
                  Statut
                </th>
                <th scope="col" className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {users.map(user => (
                <tr key={user.uid} className="hover:bg-stone-50/50">
                  <td className="px-4 py-3 font-sans text-sm text-stone-700 font-medium">
                    {user.displayName}
                  </td>
                  <td className="px-4 py-3 font-sans text-sm text-stone-500">
                    {user.email}
                  </td>
                  <td className="px-4 py-3 font-sans text-sm text-stone-500 capitalize">
                    {user.role}
                  </td>
                  <td className="px-4 py-3">
                    <span className={`inline-flex items-center px-2 py-0.5 rounded-full
                                     text-xs font-medium font-sans
                                     ${user.active
                                       ? 'bg-sage-100 text-sage-700'
                                       : 'bg-stone-100 text-stone-500'}`}>
                      {user.active ? 'Actif' : 'Inactif'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <ConfirmDialog
                      title={user.active ? 'Désactiver le compte' : 'Activer le compte'}
                      description={user.active
                        ? `${user.displayName} ne pourra plus se connecter.`
                        : `${user.displayName} pourra de nouveau se connecter.`}
                      onConfirm={() => handleToggle(user.uid, user.active)}
                    >
                      <Button
                        variant="ghost"
                        size="sm"
                        className="font-sans text-xs text-stone-500 hover:text-stone-700"
                      >
                        {user.active ? 'Désactiver' : 'Activer'}
                      </Button>
                    </ConfirmDialog>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
```

---

## Critères de succès

- Le DSI peut créer un compte via le dialog ; un toast confirme la création
- La liste des utilisateurs se rafraîchit après création
- Activer / désactiver un compte met à jour Firestore et le badge statut
- Un étudiant sans `classId` est rejeté par la validation zod côté client et côté API
- Aucune erreur TypeScript