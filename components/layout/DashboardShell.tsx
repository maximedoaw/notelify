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
