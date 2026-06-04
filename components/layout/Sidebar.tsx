'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  LayoutDashboard, Users, Settings, BookOpen,
  GraduationCap, CheckSquare, BarChart3,
  FileText, ListChecks, Download, LogOut,
} from 'lucide-react'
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

export function Sidebar({ className }: { className?: string }) {
  const { profile } = useAuth()
  const pathname    = usePathname()

  if (!profile) return null

  const items = NAV_ITEMS[profile.role] ?? []

  return (
    <aside className={cn("hidden md:flex w-56 bg-white border-r border-stone-200 flex-col h-screen sticky top-0 shrink-0", className)}>

      {/* Brand */}
      <div className="px-4 py-5 border-b border-stone-200">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-amber-400 flex items-center justify-center">
            <span className="text-white font-display font-bold text-sm">E</span>
          </div>
          <span className="font-display font-semibold text-stone-900 text-base">EvalTrack</span>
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
          <div className="w-7 h-7 rounded-full bg-amber-100 flex items-center justify-center shrink-0">
            <span className="font-sans text-xs font-medium text-amber-700">{profile.displayName.charAt(0).toUpperCase()}</span>
          </div>
          <div className="min-w-0">
            <p className="font-sans text-xs font-medium text-stone-700 truncate">{profile.displayName}</p>
            <p className="font-sans text-xs text-stone-400 truncate capitalize">{profile.role}</p>
          </div>
        </div>
        <button
          onClick={() => signOut()}
          className="flex items-center gap-2 w-full px-3 py-2 rounded-lg font-sans text-sm text-stone-500 hover:bg-stone-100 hover:text-stone-700 transition-colors"
          aria-label="Se déconnecter"
        >
          <LogOut size={14} />
          Déconnexion
        </button>
      </div>
    </aside>
  )
}
