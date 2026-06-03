import { StatusBadge } from '@/components/shared/StatusBadge'
import { cn } from '@/lib/utils'
import type { Evaluation } from '@/lib/types'
import { Button } from '@/components/ui/button'

const TYPE_LABELS: Record<string, string> = {
  devoir: 'Devoir', examen: 'Examen', tp: 'TP', projet: 'Projet',
}

interface EvaluationCardProps {
  evaluation: Evaluation
  onClick: () => void
  onEdit?: () => void
  onDelete?: () => void
}

export function EvaluationCard({ evaluation, onClick, onEdit, onDelete }: EvaluationCardProps) {
  return (
    <div className={cn('w-full bg-white border border-stone-200 rounded-xl shadow-card p-4', 'hover:border-amber-200 hover:shadow-md transition-all')}>
      <div className="flex items-start justify-between gap-2 mb-2">
        <div>
          <h3 className="font-display font-semibold text-stone-900 text-sm leading-tight">{evaluation.title}</h3>
          <div className="flex items-center gap-3 mt-2">
            <span className="font-sans text-xs text-stone-400">{TYPE_LABELS[evaluation.type]}</span>
            <span className="font-sans text-xs text-stone-400">Coeff. {evaluation.coefficient}</span>
            <span className="font-sans text-xs text-stone-400">{new Date(evaluation.date).toLocaleDateString('fr-FR')}</span>
          </div>
        </div>
        <div className="flex flex-col items-end gap-2">
          <StatusBadge status={evaluation.status} />
          <div className="flex gap-2">
            {onEdit && <Button variant="outline" size="sm" onClick={onEdit}>Éditer</Button>}
            {onDelete && <Button variant="destructive" size="sm" onClick={onDelete}>Supprimer</Button>}
          </div>
        </div>
      </div>
      {evaluation.rejectedReason && (
        <p className="mt-2 text-xs text-red-600 bg-red-50 px-2 py-1 rounded-md font-sans">Rejeté : {evaluation.rejectedReason}</p>
      )}
      <div className="mt-3">
        <button onClick={onClick} className="text-xs text-amber-600 underline">Voir les notes</button>
      </div>
    </div>
  )
}

export default EvaluationCard
