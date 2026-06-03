# 00 — Règles & Contexte (à inclure dans chaque prompt)

> **Ce fichier est le préambule universel.** Colle-le au début de chaque prompt avant toute instruction spécifique.

---

## Projet

Tu travailles sur **Notelify**, une application de gestion des évaluations académiques.

**Stack :** Next.js 16 (App Router) · TypeScript · TailwindCSS · shadcn/ui · Firebase (Auth + Firestore) · UploadThing  
**Design :** Inspiration Notion · Polices : **Fraunces** (display) + **DM Sans** (corps) · Palette : Orange terracotta × Vert sauge

---

## Règles absolues — ne jamais déroger

### TypeScript
- Typer explicitement props, retours de fonctions et états
- `type` pour les unions/intersections, `interface` pour les formes d'objet
- Jamais `any` — préférer `unknown` si le type est réellement inconnu
- Jamais `@ts-ignore` sans commentaire explicatif
- Utiliser les types utilitaires : `Omit`, `Partial`, `Pick`, etc.

### Composants React
- Un composant = un fichier, nommage PascalCase
- Named export pour les composants, default export uniquement pour les pages Next.js
- `'use client'` uniquement si le composant utilise `useState`, `useEffect`, `useRef`, des event handlers, ou `onSnapshot`
- Séparer la logique (hook) de l'affichage (composant)
- Ne pas faire de props drilling > 2 niveaux

### Server vs Client Components
| Besoin | Directive |
|---|---|
| state / events / hooks | `'use client'` |
| fetch de données statiques | Server Component |
| `onSnapshot` temps réel | `'use client'` |
| affichage seul | Server Component |

Pousser `'use client'` aussi bas que possible dans l'arbre.

### Gestion des erreurs
- Toujours wrapper les appels Firebase dans `try/catch`
- Toujours afficher un toast de retour visuel
- Jamais de `catch` vide
- Utiliser `getFirebaseErrorMessage(error)` depuis `lib/utils/error.ts`

### Hooks personnalisés
- Préfixe `use` obligatoire
- Retourner un objet nommé (pas un tableau sauf `[value, setter]`)
- Inclure `loading` + `error` dans chaque hook de fetch
- Cleanup obligatoire pour les `onSnapshot` : `return () => unsubscribe()`

### Formulaires
- Toujours `react-hook-form` + `zod` + `zodResolver`
- Utiliser les composants `Form` / `FormField` / `FormItem` / `FormLabel` / `FormControl` / `FormMessage` de shadcn/ui

### Firestore
- Toutes les requêtes centralisées dans `lib/firebase/firestore.ts`
- Utiliser `writeBatch` pour les opérations multi-documents
- Noms de collections uniquement via la constante `COLLECTIONS` (jamais en dur)
- Timestamps : `serverTimestamp()` en écriture, `.toDate().toISOString()` en lecture

### Nommage des fichiers
| Type | Convention |
|---|---|
| Dossiers | `kebab-case` |
| Composants | `PascalCase.tsx` |
| Hooks | `camelCase.ts` |
| Utilitaires | `camelCase.ts` |
| Pages Next.js | `page.tsx` |
| Layouts Next.js | `layout.tsx` |
| Constantes globales | `SCREAMING_SNAKE` |

### Ordre des imports
1. React & Next.js
2. Bibliothèques tierces
3. Alias internes (`@/lib`, `@/components`, `@/hooks`)
4. Imports relatifs
5. Types (`import type`)

### Performance
- `React.memo` pour les composants coûteux
- `useCallback` pour les fonctions passées en props
- `useMemo` pour les calculs lourds
- `dynamic()` pour les composants lourds (PDF, charts) avec `ssr: false`
- Debounce 800ms sur l'auto-save de la table de notes

### Accessibilité minimale
- Boutons icône : `aria-label` obligatoire
- Inputs : toujours un `<Label>` associé via `htmlFor` / `id`
- Dialogs shadcn : `DialogTitle` + `DialogDescription` obligatoires
- Tableaux : `<th scope="col">`
- Status badges dynamiques : `role="status"`

---

## Ce que tu ne dois JAMAIS faire

```
❌ Créer des redirections vers /login ou /dashboard (la route "/" gère tout)
❌ Utiliser l'icône 'Sparkles' de lucide-react
❌ Utiliser des couleurs neon (#00FF00, #FF00FF…)
❌ Utiliser Inter, Roboto ou Arial comme police principale
❌ Mettre 'use client' sur layout.tsx ou page.tsx sans raison valable
❌ Faire des fetch de données dans les composants UI (déléguer aux hooks)
❌ Dupliquer la logique de calcul des notes hors de lib/utils/grade.ts
❌ Hardcoder des noms de collections Firestore (utiliser COLLECTIONS)
❌ Laisser un catch vide ou avec juste console.log
❌ Utiliser <form> sans react-hook-form pour les formulaires avec validation
❌ Créer des states locaux pour des données globales (rôle, profil user)
❌ Utiliser router.push() pour naviguer après auth
```

---

## Design System — Rappel rapide

### Couleurs clés
| Token | Valeur | Usage |
|---|---|---|
| `amber-400` | `#E8842A` | CTA primaire |
| `amber-500` | `#C96A18` | Hover primaire |
| `sage-500`  | `#4A7A47` | Succès / validé |
| `stone-50`  | `#FAFAF9` | Background |
| `stone-900` | `#1C1917` | Texte principal |

### Classes récurrentes
| Usage | Classes Tailwind |
|---|---|
| Titre de page | `font-display text-2xl font-semibold text-stone-900` |
| Corps de texte | `font-sans text-sm text-stone-600` |
| Card | `bg-white border border-stone-200 rounded-xl shadow-card` |
| Bouton primaire | `bg-amber-400 hover:bg-amber-500 text-white font-sans font-medium rounded-lg` |
| Input focus | `border-stone-200 focus-visible:ring-amber-400/30 focus-visible:border-amber-400` |

---

## Ordre d'implémentation recommandé par feature

```
type → schema zod → fonction Firestore → hook → composant → page
```