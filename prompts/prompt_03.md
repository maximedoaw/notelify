# 03 — Layout Dashboard : Sidebar, Header & Navigation

> **Contexte :** Voir `00_regles_et_contexte.md`. Auth et routage sont en place (`02` terminé).  
> **Résultat attendu :** Le `DashboardShell` affiche une Sidebar Notion-like + un Header, filtrés selon le rôle de l'utilisateur connecté.

---

## Fichiers à créer / modifier

### 1. `components/layout/Sidebar.tsx`

Sidebar style Notion : fond blanc, items sobres, état actif ambre, avatar + déconnexion en bas.

```tsx
'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  LayoutDashboard, Users, Settings, BookOpen,
  GraduationCap, CheckSquare, BarChart3,
  FileText, ListChecks, Download, LogOut,
} from 'lucide-react'
// ❌ N'JAMAIS importer Sparkles
import { useAuth } from '@/providers/AuthProvider'
import { signOut } from '@/lib/firebase/auth'
import { cn } from '@/lib/utils/cn'
import type { Role } from '@/lib/types'

interface NavItem {
  href:  string
  label: string
  icon:  React.ElementType
}

const NAV_ITEMS: Record<Role, NavItem[]> = {
  dsi: [
    { href: '/overview',     label: "Vue d'ensemble", icon: LayoutDashboard },
    { href: '/dsi/users',    label: 'Utilisateurs',   icon: Users           },
    { href: '/dsi/settings', label: 'Paramètres',     icon: Settings        },
  ],
  daac: [
    { href: '/overview',         label: "Vue d'ensemble", icon: LayoutDashboard },
    { href: '/daac/classes',     label: 'Classes',         icon: BookOpen        },
    { href: '/daac/subjects',    label: 'Matières',        icon: GraduationCap   },
    { href: '/daac/validations', label: 'Validations',     icon: CheckSquare     },
    { href: '/daac/stats',       label: 'Statistiques',    icon: BarChart3       },
  ],
  teacher: [
    { href: '/overview',            label: "Vue d'ensemble", icon: LayoutDashboard },
    { href: '/teacher/evaluations', label: 'Évaluations',    icon: FileText        },
  ],
  student: [
    { href: '/overview',           label: "Vue d'ensemble", icon: LayoutDashboard },
    { href: '/student/grades',     label: 'Mes notes',       icon: ListChecks      },
    { href: '/student/transcript', label: 'Mon relevé',      icon: Download        },
  ],
}

export function Sidebar() {
  const { profile } = useAuth()
  const pathname    = usePathname()

  if (!profile) return null

  const items = NAV_ITEMS[profile.role] ?? []

  return (
    <aside className="w-56 bg-white border-r border-stone-200 flex flex-col
                      h-screen sticky top-0 shrink-0">

      {/* Brand */}
      <div className="px-4 py-5 border-b border-stone-200">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-amber-400 flex items-center justify-center">
            <span className="text-white font-display font-bold text-sm">E</span>
          </div>
          <span className="font-display font-semibold text-stone-900 text-base">
            EvalTrack
          </span>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-2 py-3 overflow-y-auto">
        {items.map(({ href, label, icon: Icon }) => {
          const isActive = pathname === href || pathname.startsWith(href + '/')
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                'flex items-center gap-2.5 px-3 py-2 rounded-lg mb-0.5',
                'font-sans text-sm transition-colors',
                isActive
                  ? 'bg-amber-50 text-amber-700 font-medium'
                  : 'text-stone-600 hover:bg-stone-100 hover:text-stone-900'
              )}
            >
              <Icon size={16} className="shrink-0" />
              {label}
            </Link>
          )
        })}
      </nav>

      {/* Pied de sidebar */}
      <div className="px-3 py-4 border-t border-stone-200">
        <div className="flex items-center gap-2.5 px-2 py-2 mb-1 rounded-lg">
          <div className="w-7 h-7 rounded-full bg-amber-100 flex items-center
                          justify-center shrink-0">
            <span className="font-sans text-xs font-medium text-amber-700">
              {profile.displayName.charAt(0).toUpperCase()}
            </span>
          </div>
          <div className="min-w-0">
            <p className="font-sans text-xs font-medium text-stone-700 truncate">
              {profile.displayName}
            </p>
            <p className="font-sans text-xs text-stone-400 truncate capitalize">
              {profile.role}
            </p>
          </div>
        </div>
        <button
          onClick={() => signOut()}
          className="flex items-center gap-2 w-full px-3 py-2 rounded-lg
                     font-sans text-sm text-stone-500 hover:bg-stone-100
                     hover:text-stone-700 transition-colors"
          aria-label="Se déconnecter"
        >
          <LogOut size={14} />
          Déconnexion
        </button>
      </div>
    </aside>
  )
}
```

---

### 2. `components/layout/Header.tsx`

Header sobre avec titre de page + cloche de notifications :

```tsx
'use client'
import { Bell } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/providers/AuthProvider'
import { useNotifications } from '@/lib/hooks/useNotifications'
import { cn } from '@/lib/utils/cn'

interface HeaderProps {
  title?: string
}

export function Header({ title }: HeaderProps) {
  const { profile }                       = useAuth()
  const { count, markAllRead, notifs }    = useNotifications(profile?.uid ?? '')

  return (
    <header className="h-14 border-b border-stone-200 bg-white px-6
                       flex items-center justify-between shrink-0">
      <div />

      {/* Actions */}
      <div className="flex items-center gap-2">
        {/* Cloche notifications */}
        <div className="relative">
          <Button
            variant="ghost"
            size="icon"
            aria-label="Notifications"
            onClick={markAllRead}
            className="text-stone-500 hover:text-stone-700 hover:bg-stone-100 rounded-lg"
          >
            <Bell size={18} />
          </Button>
          {count > 0 && (
            <span className={cn(
              'absolute -top-0.5 -right-0.5',
              'w-4 h-4 rounded-full bg-amber-400',
              'flex items-center justify-center',
              'font-sans text-[10px] font-medium text-white',
            )}>
              {count > 9 ? '9+' : count}
            </span>
          )}
        </div>
      </div>
    </header>
  )
}
```

---

### 3. `components/shared/PageHeader.tsx`

```tsx
interface PageHeaderProps {
  title:     string
  subtitle?: string
  action?:   React.ReactNode
}

export function PageHeader({ title, subtitle, action }: PageHeaderProps) {
  return (
    <div className="flex items-start justify-between mb-6">
      <div>
        <h1 className="font-display text-2xl font-semibold text-stone-900 leading-tight">
          {title}
        </h1>
        {subtitle && (
          <p className="font-sans text-sm text-stone-400 mt-0.5">{subtitle}</p>
        )}
      </div>
      {action}
    </div>
  )
}
```

---

### 4. `components/layout/DashboardShell.tsx` — Version complète

Remplace le squelette créé au prompt 02 :

```tsx
'use client'
import { Sidebar } from './Sidebar'
import { Header }  from './Header'

interface DashboardShellProps {
  children?: React.ReactNode
}

export function DashboardShell({ children }: DashboardShellProps) {
  return (
    <div className="flex h-screen bg-stone-50">
      <Sidebar />

      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <Header />

        <main className="flex-1 overflow-y-auto p-6">
          {children ?? (
            <p className="font-sans text-sm text-stone-400">
              Sélectionne une section dans la sidebar.
            </p>
          )}
        </main>
      </div>
    </div>
  )
}
```

---

### 5. `app/(dashboard)/layout.tsx`

Layout pour toutes les routes du dashboard :

```tsx
import { DashboardShell } from '@/components/layout/DashboardShell'

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return <DashboardShell>{children}</DashboardShell>
}
```

---

### 6. `app/(dashboard)/overview/page.tsx`

Page d'accueil générique (stub, à enrichir plus tard) :

```tsx
import { PageHeader } from '@/components/shared/PageHeader'

export default function OverviewPage() {
  return (
    <div>
      <PageHeader
        title="Vue d'ensemble"
        subtitle="Bienvenue sur EvalTrack"
      />
      <p className="font-sans text-sm text-stone-500">
        Sélectionne une section dans la sidebar pour commencer.
      </p>
    </div>
  )
}
```

---

## Critères de succès

- La Sidebar affiche uniquement les items correspondant au rôle de l'utilisateur connecté
- L'item actif est mis en évidence (fond amber-50, texte amber-700)
- Le bouton Déconnexion fonctionne et ramène à la LoginPage
- La cloche affiche le nombre de notifications non lues
- Aucune erreur TypeScript
- `Sparkles` n'est nulle part dans le code