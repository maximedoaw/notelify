# 02 — Authentification, Routage & Middleware

> **Contexte :** Voir `00_regles_et_contexte.md`. Le projet est initialisé (`01` terminé).  
> **Résultat attendu :** L'authentification fonctionne, la route `/` affiche la LoginPage ou le DashboardShell selon l'état auth, le middleware protège les routes de rôle.

---

## Principe fondamental — La route "/" est l'unique point d'entrée

**Règle absolue :** il n'existe aucune redirection automatique vers `/login` ou `/dashboard` dans `middleware.ts`. La page `/` est un composant intelligent qui décide quoi afficher selon l'état d'auth, **sans changer l'URL**.

---

## Fichiers à créer

### 1. `lib/firebase/auth.ts`

```ts
import {
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  type UserCredential,
} from 'firebase/auth'
import { auth } from './config'

export async function signIn(email: string, password: string): Promise<UserCredential> {
  return signInWithEmailAndPassword(auth, email, password)
}

export async function signOut(): Promise<void> {
  await firebaseSignOut(auth)
}
```

---

### 2. `providers/AuthProvider.tsx`

```tsx
'use client'
import { createContext, useContext, useEffect, useState } from 'react'
import { onAuthStateChanged, User } from 'firebase/auth'
import { doc, getDoc } from 'firebase/firestore'
import { auth, db } from '@/lib/firebase/config'
import { COLLECTIONS } from '@/lib/firebase/collections'
import type { UserProfile } from '@/lib/types'

interface AuthContextValue {
  user:    User | null
  profile: UserProfile | null
  loading: boolean
}

const AuthContext = createContext<AuthContextValue>({
  user: null, profile: null, loading: true,
})

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user,    setUser]    = useState<User | null>(null)
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        const snap = await getDoc(doc(db, COLLECTIONS.USERS, firebaseUser.uid))
        const data = snap.exists() ? (snap.data() as UserProfile) : null
        setProfile(data)
        setUser(firebaseUser)

        // Synchroniser le cookie de rôle pour le middleware
        if (data?.role) {
          document.cookie = `eval-role=${data.role}; path=/; max-age=86400; SameSite=Strict`
        }
      } else {
        setUser(null)
        setProfile(null)
        document.cookie = 'eval-role=; path=/; max-age=0'
      }
      setLoading(false)
    })
    return () => unsub()
  }, [])

  return (
    <AuthContext.Provider value={{ user, profile, loading }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth doit être utilisé dans AuthProvider')
  return ctx
}
```

---

### 3. `app/layout.tsx` — Root layout

Intègre les polices Fraunces + DM Sans et l'AuthProvider :

```tsx
import { Fraunces, DM_Sans } from 'next/font/google'
import { AuthProvider } from '@/providers/AuthProvider'
import './globals.css'

const fraunces = Fraunces({
  subsets: ['latin'],
  variable: '--font-display',
  weight: ['400', '600', '700'],
  display: 'swap',
})

const dmSans = DM_Sans({
  subsets: ['latin'],
  variable: '--font-sans',
  weight: ['300', '400', '500', '600'],
  display: 'swap',
})

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" className={`${fraunces.variable} ${dmSans.variable}`}>
      <body className="bg-stone-50 font-sans antialiased">
        <AuthProvider>
          {children}
        </AuthProvider>
      </body>
    </html>
  )
}
```

---

### 4. `components/shared/LoadingScreen.tsx`

Écran de chargement minimaliste affiché pendant la résolution de l'état auth :

```tsx
export function LoadingScreen() {
  return (
    <div className="min-h-screen bg-stone-50 flex items-center justify-center">
      <div className="flex flex-col items-center gap-3">
        <div className="w-8 h-8 rounded-lg bg-amber-400 animate-pulse" />
        <p className="font-sans text-sm text-stone-400">Chargement…</p>
      </div>
    </div>
  )
}
```

---

### 5. `components/auth/LoginPage.tsx`

Page de connexion complète avec react-hook-form + zod :

```tsx
'use client'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { signIn } from '@/lib/firebase/auth'
import { getFirebaseErrorMessage } from '@/lib/utils/error'
import { Button } from '@/components/ui/button'
import { Input }  from '@/components/ui/input'
import {
  Form, FormControl, FormField, FormItem, FormLabel, FormMessage
} from '@/components/ui/form'

const LoginSchema = z.object({
  email:    z.string().email('Email invalide'),
  password: z.string().min(1, 'Mot de passe requis'),
})
type LoginInput = z.infer<typeof LoginSchema>

export function LoginPage() {
  const [serverError, setServerError] = useState('')
  const form = useForm<LoginInput>({ resolver: zodResolver(LoginSchema) })

  async function onSubmit(data: LoginInput) {
    setServerError('')
    try {
      await signIn(data.email, data.password)
      // Pas de redirect — AuthProvider met à jour le contexte
      // → RootPage re-rend DashboardShell automatiquement
    } catch (error) {
      setServerError(getFirebaseErrorMessage(error))
    }
  }

  return (
    <div className="min-h-screen bg-stone-50 flex items-center justify-center p-4">
      <div className="w-full max-w-sm space-y-6">

        {/* Brand */}
        <div className="text-center">
          <div className="inline-flex items-center justify-center w-10 h-10
                          rounded-xl bg-amber-400 mb-4">
            <span className="text-white font-display font-bold text-lg">E</span>
          </div>
          <h1 className="font-display text-2xl font-semibold text-stone-900">
            EvalTrack
          </h1>
          <p className="text-sm text-stone-400 mt-1 font-sans">
            Gestion des évaluations académiques
          </p>
        </div>

        {/* Card */}
        <div className="bg-white border border-stone-200 rounded-xl shadow-card p-6">
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">

              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="font-sans text-sm font-medium text-stone-700">
                      Email
                    </FormLabel>
                    <FormControl>
                      <Input
                        {...field}
                        type="email"
                        placeholder="vous@etablissement.cm"
                        className="border-stone-200 focus-visible:ring-amber-400/30
                                   focus-visible:border-amber-400"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="password"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="font-sans text-sm font-medium text-stone-700">
                      Mot de passe
                    </FormLabel>
                    <FormControl>
                      <Input
                        {...field}
                        type="password"
                        className="border-stone-200 focus-visible:ring-amber-400/30
                                   focus-visible:border-amber-400"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {serverError && (
                <p className="text-sm text-red-600 bg-red-50 px-3 py-2 rounded-lg">
                  {serverError}
                </p>
              )}

              <Button
                type="submit"
                disabled={form.formState.isSubmitting}
                className="w-full bg-amber-400 hover:bg-amber-500 text-white
                           font-sans font-medium"
              >
                {form.formState.isSubmitting ? 'Connexion…' : 'Se connecter'}
              </Button>

            </form>
          </Form>
        </div>

        <p className="text-center text-xs text-stone-400 font-sans">
          Accès réservé au personnel et étudiants de l'établissement
        </p>
      </div>
    </div>
  )
}
```

---

### 6. `components/layout/RoleGuard.tsx`

```tsx
import { useAuth } from '@/providers/AuthProvider'
import type { Role } from '@/lib/types'

interface RoleGuardProps {
  allowedRoles: Role[]
  children:     React.ReactNode
  fallback?:    React.ReactNode
}

export function RoleGuard({ allowedRoles, children, fallback = null }: RoleGuardProps) {
  const { profile, loading } = useAuth()
  if (loading)                                          return null
  if (!profile || !allowedRoles.includes(profile.role)) return <>{fallback}</>
  return <>{children}</>
}
```

---

### 7. `app/page.tsx` — Point d'entrée unique

⚠️ Ne jamais modifier cette logique : pas de redirect, l'URL reste "/" dans tous les cas.

```tsx
'use client'
import { useAuth }        from '@/providers/AuthProvider'
import { LoginPage }      from '@/components/auth/LoginPage'
import { DashboardShell } from '@/components/layout/DashboardShell'
import { LoadingScreen }  from '@/components/shared/LoadingScreen'

export default function RootPage() {
  const { profile, loading } = useAuth()

  if (loading)   return <LoadingScreen />
  if (!profile)  return <LoginPage />
  return <DashboardShell />
}
```

---

### 8. `middleware.ts`

Le middleware protège les routes de rôle **sans jamais rediriger vers `/login`** :

```ts
import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

const ROLE_ROUTES: Record<string, string[]> = {
  '/dsi':     ['dsi'],
  '/daac':    ['daac', 'dsi'],
  '/teacher': ['teacher', 'dsi'],
  '/student': ['student'],
}

export function middleware(request: NextRequest) {
  const role = request.cookies.get('eval-role')?.value
  const path = request.nextUrl.pathname

  if (path === '/') return NextResponse.next()

  for (const [route, allowedRoles] of Object.entries(ROLE_ROUTES)) {
    if (path.startsWith(route)) {
      if (!role || !allowedRoles.includes(role)) {
        return NextResponse.redirect(new URL('/', request.url))
      }
    }
  }

  return NextResponse.next()
}

export const config = {
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico).*)'],
}
```

---

### 9. `components/layout/DashboardShell.tsx` (squelette)

Pour l'instant, crée un squelette minimal qui sera complété dans le prompt suivant :

```tsx
'use client'
import { useAuth } from '@/providers/AuthProvider'

export function DashboardShell() {
  const { profile } = useAuth()

  return (
    <div className="min-h-screen bg-stone-50 flex">
      {/* Sidebar et contenu seront ajoutés dans le prompt 03 */}
      <main className="flex-1 p-8">
        <p className="font-display text-lg text-stone-700">
          Bonjour, {profile?.displayName} ({profile?.role})
        </p>
      </main>
    </div>
  )
}
```

---

## Critères de succès

- Connexion avec un compte Firebase existant fonctionne
- Après connexion, la page reste sur `/` et affiche `DashboardShell`
- Déconnexion (à tester via la console : `signOut()`) ramène à `LoginPage` sans redirect
- Une navigation directe vers `/dsi/users` sans cookie de rôle redirige vers `/`
- Aucune erreur TypeScript