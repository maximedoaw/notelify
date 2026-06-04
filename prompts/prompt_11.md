# 11 — Polish, Responsive & Déploiement Vercel

> **Contexte :** Voir `00_regles_et_contexte.md`. Tous les modules fonctionnels sont en place (`01`–`10` terminés).  
> **Résultat attendu :** L'application est peaufinée (skeletons, loaders sur boutons, page d'accueil personnalisée par rôle, toasts, responsive), les variables d'environnement sont configurées sur Vercel, et l'app est déployée.

---

## Partie A — Skeletons de chargement

Crée un composant générique réutilisable, puis applique-le partout.

### `components/shared/LoadingSkeleton.tsx`

```tsx
import { Skeleton } from '@/components/ui/skeleton'
import { cn }       from '@/lib/utils/cn'

// ── Table skeleton ─────────────────────────────────────────────────────────────
export function TableSkeleton({ rows = 5, cols = 3 }: { rows?: number; cols?: number }) {
  return (
    <div className="bg-white border border-stone-200 rounded-xl shadow-card overflow-hidden">
      <div className="px-4 py-3 border-b border-stone-200 bg-stone-50 flex gap-6">
        {Array.from({ length: cols }).map((_, i) => (
          <Skeleton key={i} className="h-3 w-20" />
        ))}
      </div>
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="px-4 py-3 border-b border-stone-100 flex gap-6 items-center">
          {Array.from({ length: cols }).map((_, j) => (
            <Skeleton
              key={j}
              className={cn('h-4', j === 0 ? 'w-36' : j === cols - 1 ? 'w-16' : 'w-24')}
            />
          ))}
        </div>
      ))}
    </div>
  )
}

// ── Card skeleton ──────────────────────────────────────────────────────────────
export function CardSkeleton() {
  return (
    <div className="bg-white border border-stone-200 rounded-xl shadow-card p-4 space-y-2">
      <Skeleton className="h-4 w-32" />
      <Skeleton className="h-3 w-20" />
      <Skeleton className="h-3 w-16 mt-2" />
    </div>
  )
}

// ── Stats skeleton ─────────────────────────────────────────────────────────────
export function StatsSkeleton() {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
      {Array.from({ length: 4 }).map((_, i) => (
        <div key={i} className="bg-white border border-stone-200 rounded-xl shadow-card p-4 space-y-2">
          <Skeleton className="h-3 w-24" />
          <Skeleton className="h-8 w-16" />
        </div>
      ))}
    </div>
  )
}

// ── Page header skeleton ───────────────────────────────────────────────────────
export function PageHeaderSkeleton() {
  return (
    <div className="flex items-start justify-between mb-6">
      <div className="space-y-2">
        <Skeleton className="h-7 w-48" />
        <Skeleton className="h-3 w-32" />
      </div>
      <Skeleton className="h-9 w-36 rounded-lg" />
    </div>
  )
}
```

### Application des skeletons

Passe en revue chaque page et remplace les `<p>Chargement…</p>` par le skeleton adapté :

| Page | Skeleton à utiliser |
|---|---|
| `/dsi/users` | `<PageHeaderSkeleton />` + `<TableSkeleton rows={6} cols={5} />` |
| `/daac/classes` | `<PageHeaderSkeleton />` + grille de 3 `<CardSkeleton />` |
| `/daac/subjects` | `<PageHeaderSkeleton />` + `<TableSkeleton rows={4} cols={5} />` |
| `/daac/validations` | `<PageHeaderSkeleton />` + `<TableSkeleton rows={3} cols={2} />` |
| `/daac/stats` | `<PageHeaderSkeleton />` + `<StatsSkeleton />` |
| `/teacher/evaluations` | `<PageHeaderSkeleton />` + grille de 3 `<CardSkeleton />` |
| `/teacher/grades/[id]` | `<PageHeaderSkeleton />` + `<TableSkeleton rows={8} cols={3} />` |
| `/student/grades` | `<PageHeaderSkeleton />` + `<StatsSkeleton />` + `<TableSkeleton />` |
| `/student/transcript` | `<PageHeaderSkeleton />` + `<TableSkeleton rows={5} cols={3} />` |

---

## Partie B — Loaders sur les boutons d'action

**Règle :** tout bouton qui déclenche une action async (appel Firebase, fetch API, génération PDF) doit afficher un spinner + être désactivé pendant l'exécution. L'utilisateur ne doit jamais douter que son clic a été pris en compte.

### `components/shared/ButtonLoader.tsx` — Composant spinner inline

```tsx
import { cn } from '@/lib/utils/cn'

interface ButtonLoaderProps {
  loading:   boolean
  label:     string      // texte normal
  loadingLabel?: string  // texte pendant le chargement (ex: 'Enregistrement…')
  className?: string
}

export function ButtonLoader({ loading, label, loadingLabel, className }: ButtonLoaderProps) {
  return (
    <span className={cn('inline-flex items-center gap-2', className)}>
      {loading && (
        <svg
          className="animate-spin h-3.5 w-3.5 shrink-0"
          xmlns="http://www.w3.org/2000/svg"
          fill="none" viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <circle
            className="opacity-25"
            cx="12" cy="12" r="10"
            stroke="currentColor" strokeWidth="4"
          />
          <path
            className="opacity-75"
            fill="currentColor"
            d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
          />
        </svg>
      )}
      {loading ? (loadingLabel ?? `${label}…`) : label}
    </span>
  )
}
```

### Pattern d'usage — à appliquer sur TOUS les boutons d'action

```tsx
// ✅ Pattern type pour un bouton de formulaire (react-hook-form)
<Button
  type="submit"
  disabled={form.formState.isSubmitting}
  className="bg-amber-400 hover:bg-amber-500 text-white font-sans"
>
  <ButtonLoader
    loading={form.formState.isSubmitting}
    label="Créer"
    loadingLabel="Création"
  />
</Button>

// ✅ Pattern type pour un bouton d'action standalone (state local)
const [loading, setLoading] = useState(false)

async function handleAction() {
  setLoading(true)
  try {
    await doSomething()
    toast({ title: 'Fait' })
  } catch (error) {
    toast({ title: 'Erreur', description: getFirebaseErrorMessage(error), variant: 'destructive' })
  } finally {
    setLoading(false)  // TOUJOURS dans finally — même si erreur
  }
}

<Button onClick={handleAction} disabled={loading} className="...">
  <ButtonLoader loading={loading} label="Valider" loadingLabel="Validation" />
</Button>

// ✅ Pattern type pour le ConfirmDialog
// Le ConfirmDialog (prompt 04) gère déjà son propre loading interne —
// s'assurer que onConfirm est bien async et que le dialog attend la résolution.
```

### Inventaire complet des boutons à mettre à jour

Passe en revue **chaque** bouton d'action du projet et applique le pattern ci-dessus :

| Composant | Bouton | Label → LoadingLabel |
|---|---|---|
| `LoginPage` | Se connecter | → Connexion |
| `CreateUserDialog` | Créer le compte | → Création |
| `CreateClassDialog` | Créer | → Création |
| `EditClassDialog` | Enregistrer | → Enregistrement |
| `DeleteClassButton` (via ConfirmDialog) | Confirmer | → Suppression |
| `EnrollStudentDialog` | Inscrire | → Inscription |
| `StudentListSheet` — désaffecter | Désaffecter | → Désaffectation |
| `CreateSubjectDialog` | Créer | → Création |
| `EditSubjectDialog` | Enregistrer | → Enregistrement |
| `DeleteSubjectButton` (via ConfirmDialog) | Confirmer | → Suppression |
| `CreateEvaluationDialog` | Créer | → Création |
| `GradeTable` — soumettre (via ConfirmDialog) | Soumettre pour validation | → Soumission |
| `ValidationPanel` — valider | Valider | → Validation |
| `ValidationPanel` — rejeter | Confirmer le rejet | → Rejet |
| `StudentTranscriptPage` — télécharger PDF | Télécharger le relevé | → Génération |
| `Sidebar` — déconnexion | Déconnexion | → Déconnexion |

### Mise à jour du `ConfirmDialog`

Le `ConfirmDialog` créé au prompt 04 gère déjà un état `loading` interne. Vérifie que le bouton "Confirmer" utilise bien `ButtonLoader` :

```tsx
// Dans ConfirmDialog.tsx — remplacer le contenu du bouton Confirmer :
<Button
  onClick={handleConfirm}
  disabled={loading}
  className="bg-amber-400 hover:bg-amber-500 text-white font-sans"
>
  <ButtonLoader loading={loading} label="Confirmer" />
</Button>
```

---

## Partie C — Page d'accueil personnalisée par rôle (`/`)

**Objectif :** quand un utilisateur est connecté et se trouve sur `/`, au lieu d'un simple message générique, il voit un **tableau de bord personnalisé** adapté à son rôle avec les informations les plus pertinentes pour lui.

### Architecture

`app/page.tsx` reste inchangé — c'est `DashboardShell` qui rend le contenu de la route `/overview` en fonction du rôle. La page `/overview` devient le hub de chaque rôle.

### `app/(dashboard)/overview/page.tsx` — Hub intelligent par rôle

```tsx
'use client'
import { useAuth }       from '@/providers/AuthProvider'
import { DSIOverview }   from '@/components/overview/DSIOverview'
import { DAACOverview }  from '@/components/overview/DAACOverview'
import { TeacherOverview } from '@/components/overview/TeacherOverview'
import { StudentOverview } from '@/components/overview/StudentOverview'
import { LoadingScreen } from '@/components/shared/LoadingScreen'

export default function OverviewPage() {
  const { profile, loading } = useAuth()

  if (loading || !profile) return <LoadingScreen />

  switch (profile.role) {
    case 'dsi':     return <DSIOverview     profile={profile} />
    case 'daac':    return <DAACOverview    profile={profile} />
    case 'teacher': return <TeacherOverview profile={profile} />
    case 'student': return <StudentOverview profile={profile} />
    default:        return null
  }
}
```

---

### `components/overview/DSIOverview.tsx`

Le DSI voit : nombre total d'utilisateurs par rôle + raccourcis d'action rapides.

```tsx
'use client'
import { useEffect, useState } from 'react'
import Link                    from 'next/link'
import { Users, UserPlus, Settings } from 'lucide-react'
import { getAllUsers }          from '@/lib/firebase/firestore'
import { PageHeader }          from '@/components/shared/PageHeader'
import { StatsCard }           from '@/components/stats/StatsCard'
import { StatsSkeleton }       from '@/components/shared/LoadingSkeleton'
import { Button }              from '@/components/ui/button'
import type { UserProfile }    from '@/lib/types'

interface DSIOverviewProps { profile: UserProfile }

export function DSIOverview({ profile }: DSIOverviewProps) {
  const [users,   setUsers]   = useState<UserProfile[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    getAllUsers().then(setUsers).finally(() => setLoading(false))
  }, [])

  const countByRole = (role: string) => users.filter(u => u.role === role).length
  const activeCount = users.filter(u => u.active).length

  return (
    <div>
      <PageHeader
        title={`Bonjour, ${profile.displayName} 👋`}
        subtitle="Vue d'ensemble de la plateforme"
      />

      {loading ? <StatsSkeleton /> : (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
          <StatsCard label="Utilisateurs actifs" value={activeCount} variant="success" />
          <StatsCard label="Enseignants"         value={countByRole('teacher')} />
          <StatsCard label="Étudiants"           value={countByRole('student')} />
          <StatsCard label="DAAC"                value={countByRole('daac')} />
        </div>
      )}

      {/* Accès rapides */}
      <h2 className="font-display text-base font-medium text-stone-800 mb-3">
        Accès rapides
      </h2>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <Link href="/dsi/users">
          <div className="bg-white border border-stone-200 rounded-xl shadow-card p-4
                          hover:border-amber-200 hover:shadow-md transition-all flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-amber-50 flex items-center justify-center">
              <Users size={18} className="text-amber-600" />
            </div>
            <div>
              <p className="font-sans text-sm font-medium text-stone-700">Gérer les utilisateurs</p>
              <p className="font-sans text-xs text-stone-400">Créer, activer, désactiver</p>
            </div>
          </div>
        </Link>
        <Link href="/dsi/users">
          <div className="bg-white border border-stone-200 rounded-xl shadow-card p-4
                          hover:border-amber-200 hover:shadow-md transition-all flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-amber-50 flex items-center justify-center">
              <UserPlus size={18} className="text-amber-600" />
            </div>
            <div>
              <p className="font-sans text-sm font-medium text-stone-700">Nouveau compte</p>
              <p className="font-sans text-xs text-stone-400">DSI, DAAC, enseignant, étudiant</p>
            </div>
          </div>
        </Link>
        <Link href="/dsi/settings">
          <div className="bg-white border border-stone-200 rounded-xl shadow-card p-4
                          hover:border-amber-200 hover:shadow-md transition-all flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-stone-100 flex items-center justify-center">
              <Settings size={18} className="text-stone-500" />
            </div>
            <div>
              <p className="font-sans text-sm font-medium text-stone-700">Paramètres</p>
              <p className="font-sans text-xs text-stone-400">Configuration système</p>
            </div>
          </div>
        </Link>
      </div>
    </div>
  )
}
```

---

### `components/overview/DAACOverview.tsx`

Le DAAC voit : nombre d'évaluations en attente de validation, nombre de classes, accès rapides.

```tsx
'use client'
import { useEffect, useState } from 'react'
import Link                    from 'next/link'
import { CheckSquare, BookOpen, BarChart3, GraduationCap } from 'lucide-react'
import { getPendingEvaluations, getAllClasses, getAllSubjects } from '@/lib/firebase/firestore'
import { PageHeader }    from '@/components/shared/PageHeader'
import { StatsCard }     from '@/components/stats/StatsCard'
import { StatsSkeleton } from '@/components/shared/LoadingSkeleton'
import { StatusBadge }   from '@/components/shared/StatusBadge'
import type { UserProfile, Evaluation, Class } from '@/lib/types'

interface DAACOverviewProps { profile: UserProfile }

export function DAACOverview({ profile }: DAACOverviewProps) {
  const [pending,  setPending]  = useState<Evaluation[]>([])
  const [classes,  setClasses]  = useState<Class[]>([])
  const [subCount, setSubCount] = useState(0)
  const [loading,  setLoading]  = useState(true)

  useEffect(() => {
    Promise.all([
      getPendingEvaluations(),
      getAllClasses(),
      getAllSubjects().then(s => s.length),
    ]).then(([p, c, sc]) => {
      setPending(p)
      setClasses(c)
      setSubCount(sc)
    }).finally(() => setLoading(false))
  }, [])

  return (
    <div>
      <PageHeader
        title={`Bonjour, ${profile.displayName} 👋`}
        subtitle="Tableau de bord académique"
      />

      {loading ? <StatsSkeleton /> : (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
          <StatsCard
            label="En attente de validation"
            value={pending.length}
            sublabel="évaluations soumises"
            variant={pending.length > 0 ? 'warning' : 'success'}
          />
          <StatsCard label="Classes"  value={classes.length} />
          <StatsCard label="Matières" value={subCount} />
          <StatsCard
            label="Total étudiants"
            value={classes.reduce((acc, c) => acc + c.studentIds.length, 0)}
          />
        </div>
      )}

      {/* File d'attente — aperçu des 5 premières */}
      {!loading && pending.length > 0 && (
        <div className="mb-8">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-display text-base font-medium text-stone-800">
              Validations en attente
            </h2>
            <Link href="/daac/validations">
              <span className="font-sans text-xs text-amber-600 hover:text-amber-700">
                Voir tout →
              </span>
            </Link>
          </div>
          <div className="space-y-2">
            {pending.slice(0, 5).map(ev => (
              <Link key={ev.id} href={`/daac/validations/${ev.id}`}>
                <div className="flex items-center justify-between bg-white border border-stone-200
                                rounded-xl shadow-card px-4 py-3 hover:border-amber-200 transition-colors">
                  <div>
                    <p className="font-sans text-sm font-medium text-stone-700">{ev.title}</p>
                    <p className="font-sans text-xs text-stone-400 mt-0.5">
                      {new Date(ev.date).toLocaleDateString('fr-FR')}
                    </p>
                  </div>
                  <StatusBadge status={ev.status} />
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Accès rapides */}
      <h2 className="font-display text-base font-medium text-stone-800 mb-3">Accès rapides</h2>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { href: '/daac/validations', icon: CheckSquare, label: 'Validations',  sub: 'File d\'attente'    },
          { href: '/daac/classes',     icon: BookOpen,    label: 'Classes',       sub: 'Gérer les promo'    },
          { href: '/daac/subjects',    icon: GraduationCap, label: 'Matières',   sub: 'Affecter enseignants' },
          { href: '/daac/stats',       icon: BarChart3,   label: 'Statistiques', sub: 'Résultats par classe' },
        ].map(({ href, icon: Icon, label, sub }) => (
          <Link key={href} href={href}>
            <div className="bg-white border border-stone-200 rounded-xl shadow-card p-4
                            hover:border-amber-200 hover:shadow-md transition-all">
              <div className="w-8 h-8 rounded-lg bg-amber-50 flex items-center
                              justify-center mb-3">
                <Icon size={16} className="text-amber-600" />
              </div>
              <p className="font-sans text-sm font-medium text-stone-700">{label}</p>
              <p className="font-sans text-xs text-stone-400 mt-0.5">{sub}</p>
            </div>
          </Link>
        ))}
      </div>
    </div>
  )
}
```

---

### `components/overview/TeacherOverview.tsx`

L'enseignant voit : ses évaluations récentes (tous statuts), résumé des statuts, accès rapide à la saisie.

```tsx
'use client'
import { useEffect, useState } from 'react'
import Link                    from 'next/link'
import { FileText, Plus }      from 'lucide-react'
import { getEvaluationsByTeacher } from '@/lib/firebase/firestore'
import { PageHeader }    from '@/components/shared/PageHeader'
import { StatsCard }     from '@/components/stats/StatsCard'
import { StatsSkeleton } from '@/components/shared/LoadingSkeleton'
import { StatusBadge }   from '@/components/shared/StatusBadge'
import { Button }        from '@/components/ui/button'
import type { UserProfile, Evaluation } from '@/lib/types'

interface TeacherOverviewProps { profile: UserProfile }

export function TeacherOverview({ profile }: TeacherOverviewProps) {
  const [evaluations, setEvaluations] = useState<Evaluation[]>([])
  const [loading,     setLoading]     = useState(true)

  useEffect(() => {
    getEvaluationsByTeacher(profile.uid)
      .then(setEvaluations)
      .finally(() => setLoading(false))
  }, [profile.uid])

  const countByStatus = (status: string) =>
    evaluations.filter(e => e.status === status).length

  const rejectedEvals = evaluations.filter(e => e.status === 'rejected')

  return (
    <div>
      <PageHeader
        title={`Bonjour, ${profile.displayName} 👋`}
        subtitle="Tableau de bord enseignant"
        action={
          <Link href="/teacher/evaluations">
            <Button className="bg-amber-400 hover:bg-amber-500 text-white font-sans font-medium gap-2">
              <Plus size={16} />
              Nouvelle évaluation
            </Button>
          </Link>
        }
      />

      {loading ? <StatsSkeleton /> : (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
          <StatsCard label="Total évaluations"   value={evaluations.length} />
          <StatsCard label="En attente"           value={countByStatus('submitted')} variant="warning" />
          <StatsCard label="Validées"             value={countByStatus('validated')} variant="success" />
          <StatsCard label="Rejetées"             value={countByStatus('rejected')}
                     variant={rejectedEvals.length > 0 ? 'danger' : 'default'} />
        </div>
      )}

      {/* Évaluations rejetées — alerte prioritaire */}
      {!loading && rejectedEvals.length > 0 && (
        <div className="mb-6 bg-red-50 border border-red-200 rounded-xl p-4">
          <p className="font-sans text-sm font-medium text-red-700 mb-2">
            {rejectedEvals.length} évaluation{rejectedEvals.length > 1 ? 's' : ''} rejetée{rejectedEvals.length > 1 ? 's' : ''} — à corriger
          </p>
          <div className="space-y-2">
            {rejectedEvals.map(ev => (
              <Link key={ev.id} href={`/teacher/grades/${ev.id}`}>
                <div className="bg-white border border-red-100 rounded-lg px-3 py-2
                                hover:border-red-300 transition-colors">
                  <p className="font-sans text-sm font-medium text-stone-700">{ev.title}</p>
                  {ev.rejectedReason && (
                    <p className="font-sans text-xs text-red-600 mt-0.5">
                      Motif : {ev.rejectedReason}
                    </p>
                  )}
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Évaluations récentes */}
      {!loading && evaluations.length > 0 && (
        <div>
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-display text-base font-medium text-stone-800">
              Évaluations récentes
            </h2>
            <Link href="/teacher/evaluations">
              <span className="font-sans text-xs text-amber-600 hover:text-amber-700">
                Voir tout →
              </span>
            </Link>
          </div>
          <div className="space-y-2">
            {evaluations.slice(0, 5).map(ev => (
              <Link key={ev.id} href={`/teacher/grades/${ev.id}`}>
                <div className="flex items-center justify-between bg-white border border-stone-200
                                rounded-xl shadow-card px-4 py-3 hover:border-amber-200 transition-colors">
                  <div>
                    <p className="font-sans text-sm font-medium text-stone-700">{ev.title}</p>
                    <p className="font-sans text-xs text-stone-400 mt-0.5">
                      {new Date(ev.date).toLocaleDateString('fr-FR')} · Coeff. {ev.coefficient}
                    </p>
                  </div>
                  <StatusBadge status={ev.status} />
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* État vide */}
      {!loading && evaluations.length === 0 && (
        <div className="text-center py-12">
          <div className="w-12 h-12 rounded-xl bg-stone-100 flex items-center justify-center mx-auto mb-4">
            <FileText size={24} className="text-stone-400" />
          </div>
          <p className="font-display text-base font-medium text-stone-700 mb-1">
            Aucune évaluation
          </p>
          <p className="font-sans text-sm text-stone-400 mb-4">
            Créez votre première évaluation pour commencer.
          </p>
          <Link href="/teacher/evaluations">
            <Button className="bg-amber-400 hover:bg-amber-500 text-white font-sans gap-2">
              <Plus size={16} />Créer une évaluation
            </Button>
          </Link>
        </div>
      )}
    </div>
  )
}
```

---

### `components/overview/StudentOverview.tsx`

L'étudiant voit : sa moyenne générale, sa mention, ses dernières notes validées, accès rapide au relevé.

```tsx
'use client'
import { useMemo }           from 'react'
import Link                  from 'next/link'
import { Download, TrendingUp } from 'lucide-react'
import { useStudentGrades }  from '@/lib/hooks/useStudentGrades'
import { useSubjects }       from '@/lib/hooks/useSubjects'
import {
  computeWeightedAverage, getMention, getMentionColor, getGradeColor,
} from '@/lib/utils/grade'
import { PageHeader }        from '@/components/shared/PageHeader'
import { StatsCard }         from '@/components/stats/StatsCard'
import { StatsSkeleton }     from '@/components/shared/LoadingSkeleton'
import { Button }            from '@/components/ui/button'
import type { UserProfile }  from '@/lib/types'

interface StudentOverviewProps { profile: UserProfile }

export function StudentOverview({ profile }: StudentOverviewProps) {
  const { grades, loading } = useStudentGrades()
  const { subjects }        = useSubjects()

  const average = useMemo(() => computeWeightedAverage(grades, subjects), [grades, subjects])
  const mention = getMention(average)

  // 5 dernières notes validées triées par date
  const recentGrades = [...grades]
    .sort((a, b) => (b.validatedAt ?? '').localeCompare(a.validatedAt ?? ''))
    .slice(0, 5)

  return (
    <div>
      <PageHeader
        title={`Bonjour, ${profile.displayName} 👋`}
        subtitle="Tableau de bord étudiant"
        action={
          grades.length > 0 ? (
            <Link href="/student/transcript">
              <Button className="bg-amber-400 hover:bg-amber-500 text-white font-sans font-medium gap-2">
                <Download size={16} />Mon relevé
              </Button>
            </Link>
          ) : undefined
        }
      />

      {loading ? <StatsSkeleton /> : grades.length === 0 ? (
        <div className="text-center py-12">
          <div className="w-12 h-12 rounded-xl bg-stone-100 flex items-center justify-center mx-auto mb-4">
            <TrendingUp size={24} className="text-stone-400" />
          </div>
          <p className="font-display text-base font-medium text-stone-700 mb-1">
            Aucune note disponible
          </p>
          <p className="font-sans text-sm text-stone-400">
            Vos notes apparaîtront ici une fois validées par le DAAC.
          </p>
        </div>
      ) : (
        <>
          {/* KPI */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 mb-8">
            <StatsCard
              label="Moyenne générale"
              value={`${average.toFixed(2)}/20`}
              variant={average >= 10 ? 'success' : 'danger'}
            />
            <StatsCard
              label="Mention"
              value={mention}
              variant={average >= 14 ? 'success' : average >= 10 ? 'default' : 'danger'}
            />
            <StatsCard
              label="Notes validées"
              value={grades.length}
              sublabel="toutes matières"
            />
          </div>

          {/* Dernières notes */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-display text-base font-medium text-stone-800">
                Dernières notes
              </h2>
              <Link href="/student/grades">
                <span className="font-sans text-xs text-amber-600 hover:text-amber-700">
                  Voir tout →
                </span>
              </Link>
            </div>
            <div className="bg-white border border-stone-200 rounded-xl shadow-card overflow-hidden">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-stone-200 bg-stone-50">
                    {['Matière', 'Note', 'Commentaire'].map(h => (
                      <th key={h} scope="col"
                          className="px-4 py-3 text-left text-xs font-medium
                                     text-stone-400 font-sans uppercase tracking-wide">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {recentGrades.map(grade => {
                    const subject = subjects.find(s => s.id === grade.subjectId)
                    return (
                      <tr key={grade.id} className="hover:bg-stone-50/50">
                        <td className="px-4 py-3 font-sans text-sm text-stone-700">
                          {subject?.name ?? '—'}
                        </td>
                        <td className={`px-4 py-3 font-sans text-sm font-medium
                                        ${getGradeColor(grade.value)}`}>
                          {grade.value !== null ? `${grade.value}/20` : 'ABS'}
                        </td>
                        <td className="px-4 py-3 font-sans text-xs text-stone-400">
                          {grade.comment || '—'}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
```

---

## Partie D — Toast global

### `app/layout.tsx` — Ajouter le Toaster shadcn

```tsx
import { Toaster } from '@/components/ui/toaster'

<AuthProvider>
  {children}
  <Toaster />
</AuthProvider>
```

### Convention de toast dans le projet

```tsx
// ✅ Succès
toast({ title: 'Action réussie', description: 'Message optionnel.' })

// ✅ Erreur
toast({ title: 'Erreur', description: message, variant: 'destructive' })

// ✅ Jamais de toast sans titre
// ✅ Toujours utiliser getFirebaseErrorMessage() pour les erreurs Firebase
```

---

## Partie E — Responsive mobile

### Sidebar — comportement mobile

```tsx
// Dans Header.tsx, ajoute à gauche du header :
import { Menu }   from 'lucide-react'
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet'
import { Sidebar } from './Sidebar'

<Sheet>
  <SheetTrigger asChild>
    <Button
      variant="ghost" size="icon"
      className="md:hidden text-stone-500"
      aria-label="Menu"
    >
      <Menu size={20} />
    </Button>
  </SheetTrigger>
  <SheetContent side="left" className="p-0 w-56">
    <Sidebar />
  </SheetContent>
</Sheet>
```

### DashboardShell — cacher la sidebar fixe sur mobile

```tsx
<aside className="hidden md:flex">
  <Sidebar />
</aside>
```

### Grilles adaptatives

```tsx
// Classes/évaluations → 1 col mobile, 2 col sm, 3 col lg
className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"

// Stats KPI → 2 col mobile, 4 col sm
className="grid grid-cols-2 sm:grid-cols-4 gap-4"
```

### Tables sur mobile

```tsx
<div className="overflow-x-auto rounded-xl">
  <table className="w-full min-w-[640px]">
    {/* ... */}
  </table>
</div>
```

---

## Partie F — Couverture des erreurs Firebase

```ts
export function getFirebaseErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    const code = (error as { code?: string }).code
    const map: Record<string, string> = {
      'auth/wrong-password':        'Mot de passe incorrect.',
      'auth/user-not-found':        'Aucun compte trouvé avec cet email.',
      'auth/too-many-requests':     'Trop de tentatives. Réessayez dans quelques minutes.',
      'auth/user-disabled':         'Ce compte a été désactivé.',
      'auth/invalid-email':         'Adresse email invalide.',
      'auth/email-already-in-use':  'Cette adresse email est déjà utilisée.',
      'auth/weak-password':         'Le mot de passe doit faire au moins 8 caractères.',
      'auth/network-request-failed':'Erreur réseau. Vérifiez votre connexion.',
      'permission-denied':          'Accès refusé. Vos droits sont insuffisants.',
      'not-found':                  'Document introuvable.',
      'already-exists':             'Ce document existe déjà.',
      'resource-exhausted':         'Quota Firestore dépassé. Réessayez plus tard.',
      'unavailable':                'Service temporairement indisponible.',
      'deadline-exceeded':          'Délai d\'attente dépassé. Réessayez.',
    }
    return code ? (map[code] ?? error.message) : error.message
  }
  return 'Une erreur inattendue est survenue.'
}
```

---

## Partie G — Déploiement Vercel

### Étape 1 — Préparer le repo

```bash
git init
git add .
git commit -m "feat: EvalTrack MVP initial"
git remote add origin https://github.com/TON_ORG/evaltrack.git
git push -u origin main
```

### Étape 2 — Importer sur Vercel

1. Aller sur [vercel.com/new](https://vercel.com/new)
2. Importer le repo GitHub
3. Framework preset : **Next.js** (auto-détecté)

### Étape 3 — Variables d'environnement Vercel

| Variable | Environnement |
|---|---|
| `NEXT_PUBLIC_FIREBASE_API_KEY` | Production + Preview |
| `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN` | Production + Preview |
| `NEXT_PUBLIC_FIREBASE_PROJECT_ID` | Production + Preview |
| `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET` | Production + Preview |
| `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID` | Production + Preview |
| `NEXT_PUBLIC_FIREBASE_APP_ID` | Production + Preview |
| `FIREBASE_ADMIN_PROJECT_ID` | Production uniquement |
| `FIREBASE_ADMIN_CLIENT_EMAIL` | Production uniquement |
| `FIREBASE_ADMIN_PRIVATE_KEY` | Production uniquement |
| `UPLOADTHING_SECRET` | Production + Preview |
| `UPLOADTHING_APP_ID` | Production + Preview |

### Étape 4 — Domaine autorisé Firebase

Console Firebase → Authentication → Settings → Authorized domains → ajouter le domaine Vercel.

### Étape 5 — Déployer

```bash
vercel --prod
# ou git push sur main
```

---

## Checklist finale avant mise en production

### Fonctionnel
- [x] Connexion / déconnexion fonctionne
- [] La page `/` affiche le bon tableau de bord selon le rôle (DSI / DAAC / Enseignant / Étudiant)
- [x] DSI peut créer des comptes de tous les rôles
- [x] DAAC peut créer classes, matières, inscrire / désaffecter des étudiants
- [x] DAAC peut modifier et supprimer classes et matières
- [x] Enseignant peut créer une évaluation, saisir et soumettre des notes
- [x] DAAC peut valider ou rejeter des évaluations
- [ ] Étudiant voit ses notes validées et sa moyenne
- [ ] Étudiant peut télécharger son relevé PDF
- [ ] Notifications temps réel arrivent sur la cloche
- [ ] Statistiques DAAC affichent les bonnes données

### Polish
- [ ] Tous les boutons d'action affichent un spinner + sont désactivés pendant l'exécution
- [ ] `ButtonLoader` est utilisé sur **chaque** bouton d'action (voir inventaire Partie B)
- [ ] Skeletons affichés sur tous les états de chargement
- [ ] Toasts affichés sur toutes les actions (succès + erreurs)
- [ ] `finally { setLoading(false) }` présent dans **tous** les handlers async

### Technique
- [ ] Aucune erreur TypeScript (`tsc --noEmit` passe)
- [ ] `npm run build` se termine sans erreur
- [ ] Règles Firestore déployées
- [ ] Index Firestore déployés
- [ ] Responsive : sidebar en Sheet sur mobile
- [ ] Tables avec scroll horizontal sur mobile

### Sécurité
- [ ] Variables `FIREBASE_ADMIN_*` en **Production uniquement**
- [ ] Domaine Vercel autorisé dans Firebase Auth
- [ ] Règles Firestore testées via le simulateur de la console Firebase