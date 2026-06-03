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
  const { profile }                    = useAuth()
  const { count, markAllRead }         = useNotifications(profile?.uid ?? '')

  return (
    <header className="h-14 border-b border-stone-200 bg-white px-6 flex items-center justify-between shrink-0">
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
