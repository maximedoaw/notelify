'use client'
import { useState } from 'react'
import { CheckCircle, XCircle } from 'lucide-react'
import { validateEvaluation, rejectEvaluation } from '@/lib/firebase/firestore'
import { useAuth } from '@/providers/AuthProvider'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { useToast } from '@/components/ui/use-toast'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import type { Evaluation } from '@/lib/types'

interface ValidationPanelProps {
  evaluation: Evaluation
  onDone: () => void
}

export function ValidationPanel({ evaluation, onDone }: ValidationPanelProps) {
  const { profile } = useAuth()
  const { toast } = useToast()
  const [rejectReason, setRejectReason] = useState('')
  const [showReject, setShowReject] = useState(false)

  async function handleValidate() {
    if (!profile) return
    try {
      await validateEvaluation(evaluation.id, profile.uid)
      toast({ title: 'Notes validées', description: 'Les étudiants ont été notifiés.' })
      onDone()
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Erreur'
      toast({ title: 'Erreur', description: message, variant: 'destructive' })
    }
  }

  async function handleReject() {
    if (!rejectReason.trim()) {
      toast({ title: 'Motif requis', variant: 'destructive' })
      return
    }
    try {
      await rejectEvaluation(evaluation.id, rejectReason, evaluation.teacherId)
      toast({ title: 'Évaluation rejetée', description: "L'enseignant a été notifié." })
      onDone()
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Erreur'
      toast({ title: 'Erreur', description: message, variant: 'destructive' })
    }
  }

  if (evaluation.status !== 'submitted') return null

  return (
    <div className="bg-white border border-stone-200 rounded-xl shadow-card p-4 space-y-4">
      <p className="font-sans text-sm font-medium text-stone-700">Actions de validation</p>

      <div className="flex gap-2">
        <ConfirmDialog
          title="Valider les notes"
          description="Les notes seront publiées et les étudiants notifiés. Cette action est irréversible."
          onConfirm={handleValidate}
        >
          <Button className="gap-2 bg-sage-500 hover:bg-sage-600 text-white font-sans">
            <CheckCircle size={16} /> Valider
          </Button>
        </ConfirmDialog>

        <Button variant="ghost" onClick={() => setShowReject(!showReject)} className="gap-2 text-red-600 hover:bg-red-50 font-sans">
          <XCircle size={16} /> Rejeter
        </Button>
      </div>

      {showReject && (
        <div className="space-y-2">
          <Textarea
            placeholder="Motif du rejet (obligatoire)…"
            value={rejectReason}
            onChange={e => setRejectReason((e.target as HTMLTextAreaElement).value)}
            className="border-stone-200 font-sans text-sm focus-visible:ring-amber-400/30 resize-none"
            rows={3}
          />
          <Button onClick={handleReject} disabled={!rejectReason.trim()} className="bg-red-500 hover:bg-red-600 text-white font-sans font-medium w-full">
            Confirmer le rejet
          </Button>
        </div>
      )}
    </div>
  )
}

export default ValidationPanel
