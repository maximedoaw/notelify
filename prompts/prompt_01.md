# 01 — Configuration initiale du projet

> **Contexte :** Voir `00_regles_et_contexte.md` pour les règles absolues.  
> **Résultat attendu :** Projet Next.js prêt à coder, avec toutes les dépendances, la config Firebase, le design system et la structure de fichiers en place.

---

## Ta mission

Initialise le projet EvalTrack de A à Z. Exécute les étapes dans l'ordre exact ci-dessous.

---

## Étape 1 — Création du projet et installation des dépendances

```bash
npx create-next-app@latest evaltrack \
  --typescript --tailwind --eslint --app --src-dir=false
cd evaltrack

# shadcn/ui — BaseColor: Stone
npx shadcn@latest init
npx shadcn@latest add button input label card dialog \
  table badge select tabs dropdown-menu avatar \
  separator toast form sheet popover skeleton

# Firebase
npm install firebase

# UploadThing
npm install uploadthing @uploadthing/react

# PDF
npm install @react-pdf/renderer
npm install -D @types/react-pdf

# Formulaires
npm install react-hook-form @hookform/resolvers zod

# Utilitaires
npm install clsx tailwind-merge lucide-react use-debounce
```

---

## Étape 2 — Variables d'environnement

Crée le fichier `.env.local` à la racine avec cette structure (laisser les valeurs vides) :

```env
NEXT_PUBLIC_FIREBASE_API_KEY=
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=
NEXT_PUBLIC_FIREBASE_PROJECT_ID=
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=
NEXT_PUBLIC_FIREBASE_APP_ID=


UPLOADTHING_SECRET=
UPLOADTHING_APP_ID=
```

---

## Étape 3 — `tailwind.config.ts`

Remplace le contenu par :

```ts
import type { Config } from 'tailwindcss'

const config: Config = {
  darkMode: ['class'],
  content:  ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        display: ['var(--font-display)', 'Georgia', 'serif'],
        sans:    ['var(--font-sans)', 'system-ui', 'sans-serif'],
      },
      colors: {
        amber: {
          50: '#FFF8F0', 100: '#FDECD8', 200: '#FAD4A8',
          400: '#E8842A', 500: '#C96A18', 700: '#7A3A08',
        },
        sage: {
          50: '#F2F6F2', 100: '#DDE9DC', 300: '#8FB88D',
          500: '#4A7A47', 700: '#2D4E2B',
        },
      },
      boxShadow: {
        card: '0 1px 3px 0 rgb(0 0 0 / 0.06), 0 1px 2px -1px rgb(0 0 0 / 0.04)',
      },
    },
  },
  plugins: [require('tailwindcss-animate')],
}
export default config
```

---

## Étape 4 — `app/globals.css`

Ajoute les variables CSS du design system dans `:root` :

```css
:root {
  --color-amber-50:  #FFF8F0;
  --color-amber-100: #FDECD8;
  --color-amber-200: #FAD4A8;
  --color-amber-400: #E8842A;
  --color-amber-500: #C96A18;
  --color-amber-700: #7A3A08;

  --color-sage-50:  #F2F6F2;
  --color-sage-100: #DDE9DC;
  --color-sage-300: #8FB88D;
  --color-sage-500: #4A7A47;
  --color-sage-700: #2D4E2B;

  --color-stone-50:  #FAFAF9;
  --color-stone-100: #F5F4F2;
  --color-stone-200: #E8E5E0;
  --color-stone-400: #A8A29E;
  --color-stone-600: #57534E;
  --color-stone-900: #1C1917;

  --bg:            var(--color-stone-50);
  --surface:       #FFFFFF;
  --border:        var(--color-stone-200);
  --text:          var(--color-stone-900);
  --text-muted:    var(--color-stone-400);
  --primary:       var(--color-amber-400);
  --primary-hover: var(--color-amber-500);
  --success:       var(--color-sage-500);
}
```

---

## Étape 5 — `lib/firebase/config.ts`

```ts
import { initializeApp, getApps, getApp } from 'firebase/app'
import { getAuth }      from 'firebase/auth'
import { getFirestore } from 'firebase/firestore'

const firebaseConfig = {
  apiKey:            process.env.NEXT_PUBLIC_FIREBASE_API_KEY!,
  authDomain:        process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN!,
  projectId:         process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID!,
  storageBucket:     process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET!,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID!,
  appId:             process.env.NEXT_PUBLIC_FIREBASE_APP_ID!,
}

const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp()

export const auth = getAuth(app)
export const db   = getFirestore(app)
```

---

## Étape 6 — `lib/firebase/collections.ts`

```ts
export const COLLECTIONS = {
  USERS:         'users',
  CLASSES:       'classes',
  SUBJECTS:      'subjects',
  EVALUATIONS:   'evaluations',
  GRADES:        'grades',
  NOTIFICATIONS: 'notifications',
} as const
```

---

## Étape 7 — `lib/types/index.ts`

Crée les types suivants dans ce fichier unique :

```ts
export type Role = 'dsi' | 'daac' | 'teacher' | 'student'

export interface UserProfile {
  uid:         string
  email:       string
  displayName: string
  role:        Role
  classId?:    string
  active:      boolean
  createdAt:   string
}

export interface Class {
  id:         string
  name:       string
  level:      string
  year:       string
  studentIds: string[]
}

export interface Subject {
  id:          string
  name:        string
  code:        string
  coefficient: number
  classId:     string
  teacherId:   string
}

export type EvaluationStatus = 'draft' | 'open' | 'submitted' | 'validated' | 'rejected'
export type EvaluationType   = 'devoir' | 'examen' | 'tp' | 'projet'

export interface Evaluation {
  id:              string
  title:           string
  type:            EvaluationType
  subjectId:       string
  classId:         string
  teacherId:       string
  date:            string
  coefficient:     number
  status:          EvaluationStatus
  createdAt:       string
  rejectedReason?: string
}

export type GradeStatus = 'draft' | 'submitted' | 'validated'

export interface GradeHistoryEntry {
  value:     number | null
  changedBy: string
  changedAt: string
  reason?:   string
}

export interface Grade {
  id:           string
  evaluationId: string
  studentId:    string
  teacherId:    string
  value:        number | null
  comment?:     string
  status:       GradeStatus
  submittedAt?: string
  validatedAt?: string
  history:      GradeHistoryEntry[]
}

export type NotificationType =
  | 'grade_published'
  | 'grade_modified'
  | 'validation_request'
  | 'grade_rejected'

export interface Notification {
  id:        string
  userId:    string
  title:     string
  body:      string
  type:      NotificationType
  read:      boolean
  createdAt: string
  meta?:     Record<string, string>
}
```

---

## Étape 8 — `lib/utils/cn.ts`

```ts
import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}
```

---

## Étape 9 — `lib/utils/error.ts`

```ts
export function getFirebaseErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    const code = (error as { code?: string }).code
    const map: Record<string, string> = {
      'auth/wrong-password':    'Mot de passe incorrect.',
      'auth/user-not-found':    'Aucun compte trouvé avec cet email.',
      'auth/too-many-requests': 'Trop de tentatives. Réessayez plus tard.',
      'permission-denied':      'Accès refusé.',
    }
    return code ? (map[code] ?? error.message) : error.message
  }
  return 'Une erreur inattendue est survenue.'
}
```

---

## Étape 10 — Structure de dossiers

Crée (vides pour l'instant) tous les dossiers suivants afin que la structure soit prête :

```
app/(auth)/login/
app/(dashboard)/overview/
app/(dashboard)/dsi/users/
app/(dashboard)/dsi/settings/
app/(dashboard)/daac/classes/
app/(dashboard)/daac/subjects/
app/(dashboard)/daac/validations/
app/(dashboard)/daac/stats/
app/(dashboard)/teacher/evaluations/
app/(dashboard)/teacher/grades/[evaluationId]/
app/(dashboard)/student/grades/
app/(dashboard)/student/transcript/
app/api/admin/create-user/
components/layout/
components/grades/
components/evaluations/
components/users/
components/classes/
components/stats/
components/shared/
components/auth/
lib/hooks/
lib/schemas/
providers/
```

---

## Critères de succès

- `npm run dev` démarre sans erreur
- Tous les fichiers listés ci-dessus existent
- Les types de `lib/types/index.ts` sont importables sans erreur TypeScript
- La configuration Tailwind est chargée (amber et sage disponibles comme classes)