# 11 — Polish, Responsive & Déploiement Vercel

> **Contexte :** Voir `00_regles_et_contexte.md`. Tous les modules fonctionnels sont en place (`01`–`10` terminés).  
> **Résultat attendu :** L'application est peaufinée (skeletons, toasts, responsive), les variables d'environnement sont configurées sur Vercel, et l'app est déployée.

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
      {/* En-tête */}
      <div className="px-4 py-3 border-b border-stone-200 bg-stone-50 flex gap-6">
        {Array.from({ length: cols }).map((_, i) => (
          <Skeleton key={i} className="h-3 w-20" />
        ))}
      </div>
      {/* Lignes */}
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

## Partie B — Toast global

### `app/layout.tsx` — Ajouter le Toaster shadcn

```tsx
import { Toaster } from '@/components/ui/toaster'

// Dans le <body>, après <AuthProvider> :
<AuthProvider>
  {children}
  <Toaster />
</AuthProvider>
```

### Convention de toast dans le projet

Rappel des patterns à respecter partout :

```tsx
// ✅ Succès
toast({ title: 'Action réussie', description: 'Message optionnel.' })

// ✅ Erreur
toast({ title: 'Erreur', description: message, variant: 'destructive' })

// ✅ Jamais de toast sans titre
// ✅ Toujours utiliser getFirebaseErrorMessage() pour les erreurs Firebase
```

---

## Partie C — Responsive mobile

Applique ces ajustements dans chaque composant concerné. Les breakpoints prioritaires sont `sm` (640px) et `md` (768px).

### Sidebar — comportement mobile

```tsx
// components/layout/Sidebar.tsx
// Sur mobile (< md) : la sidebar est cachée par défaut
// Ajoute un bouton hamburger dans le Header pour l'ouvrir/fermer via un Sheet shadcn

// Import à ajouter dans Header.tsx :
import { Menu }   from 'lucide-react'
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet'
import { Sidebar } from './Sidebar'

// Dans Header.tsx, ajoute à gauche du header :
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
// components/layout/DashboardShell.tsx
// Modifier le wrapper de la Sidebar :
<aside className="hidden md:flex">   {/* était : flex */}
  <Sidebar />
</aside>
```

### Grilles adaptatives

Applique ces classes sur les grilles de cards :

```tsx
// Classes → 1 col mobile, 2 col sm, 3 col lg
className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"

// Stats KPI → 2 col mobile, 4 col sm
className="grid grid-cols-2 sm:grid-cols-4 gap-4"
```

### Tables sur mobile

Pour les tables longues (`/dsi/users`, `/daac/subjects`), ajoute un wrapper scrollable :

```tsx
<div className="overflow-x-auto rounded-xl">
  <table className="w-full min-w-[640px]">
    {/* ... */}
  </table>
</div>
```

---

## Partie D — Couverture des erreurs Firebase

Assure-toi que `lib/utils/error.ts` couvre tous les codes rencontrés dans l'app :

```ts
export function getFirebaseErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    const code = (error as { code?: string }).code
    const map: Record<string, string> = {
      // Auth
      'auth/wrong-password':        'Mot de passe incorrect.',
      'auth/user-not-found':        'Aucun compte trouvé avec cet email.',
      'auth/too-many-requests':     'Trop de tentatives. Réessayez dans quelques minutes.',
      'auth/user-disabled':         'Ce compte a été désactivé.',
      'auth/invalid-email':         'Adresse email invalide.',
      'auth/email-already-in-use':  'Cette adresse email est déjà utilisée.',
      'auth/weak-password':         'Le mot de passe doit faire au moins 8 caractères.',
      'auth/network-request-failed':'Erreur réseau. Vérifiez votre connexion.',
      // Firestore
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

## Partie E — Déploiement Vercel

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
4. Ne pas modifier les paramètres de build (`next build` / `out/`)

### Étape 3 — Variables d'environnement Vercel

Dans **Settings → Environment Variables**, ajoute toutes les variables du `.env.local` :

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

⚠️ `FIREBASE_ADMIN_PRIVATE_KEY` : coller la valeur brute avec les `\n` réels (Vercel gère l'échappement automatiquement).

### Étape 4 — Domaine autorisé Firebase

Dans la **Console Firebase → Authentication → Settings → Authorized domains**, ajouter :

- `evaltrack.vercel.app` (ou votre domaine Vercel)
- Votre domaine personnalisé si configuré

### Étape 5 — Déployer

```bash
# Redéclencher un deploy après ajout des variables :
vercel --prod

# Ou simplement pousser un commit sur main
git push
```

---

## Checklist finale avant mise en production

### Fonctionnel
- [x] Connexion / déconnexion fonctionne
- [x] DSI peut créer des comptes de tous les rôles
- [ ] DAAC peut créer classes, matières, inscrire des étudiants
- [ ] Enseignant peut créer une évaluation, saisir et soumettre des notes
- [] DAAC peut valider ou rejeter des évaluations
- [ ] Étudiant voit ses notes validées et sa moyenne
- [ ] Étudiant peut télécharger son relevé PDF
- [ ] Notifications temps réel arrivent sur la cloche
- [ ] Statistiques DAAC affichent les bonnes données

### Technique
- [ ] Aucune erreur TypeScript (`tsc --noEmit` passe)
- [ ] `npm run build` se termine sans erreur
- [ ] Règles Firestore déployées (`firebase deploy --only firestore:rules`)
- [ ] Index Firestore déployés (`firebase deploy --only firestore:indexes`)
- [ ] Skeletons affichés sur tous les états de chargement
- [ ] Toasts affichés sur toutes les actions (succès + erreurs)
- [ ] Responsive : sidebar en Sheet sur mobile
- [ ] Tables avec scroll horizontal sur mobile

### Sécurité
- [ ] Variables `FIREBASE_ADMIN_*` en **Production uniquement** (jamais `NEXT_PUBLIC_`)
- [ ] Domaine Vercel autorisé dans Firebase Auth
- [ ] `useAuth()` protège l'accès aux données dans chaque hook
- [ ] Règles Firestore testées via le simulateur de la console Firebase