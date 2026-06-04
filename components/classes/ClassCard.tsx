import { Users } from 'lucide-react'
import type { Class } from '@/lib/types'

interface ClassCardProps {
  classe:  Class
  action?: React.ReactNode
}

export function ClassCard({ classe, action }: ClassCardProps) {
  return (
    <div className="bg-white border border-stone-200 rounded-xl shadow-card p-4
                    flex items-start justify-between">
      <div>
        <h3 className="font-display font-semibold text-stone-900 text-sm">
          {classe.name}
        </h3>
        <p className="font-sans text-xs text-stone-400 mt-0.5">
          {classe.level} — {classe.year}
        </p>
        <div className="flex items-center gap-1 mt-2">
          <Users size={12} className="text-stone-400" />
          <span className="font-sans text-xs text-stone-500">
            {classe.studentIds.length} étudiant{classe.studentIds.length > 1 ? 's' : ''}
          </span>
        </div>
      </div>
      {action}
    </div>
  )
}

export default ClassCard
