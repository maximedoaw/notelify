"use client"

import React, { useState, useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { ZodError } from 'zod'
import { updateEvaluation } from '@/lib/firebase/firestore'
import CreateEvaluationSchema, { type CreateEvaluationInput } from '@/lib/schemas/evaluation.schema'
import { useToast } from '@/components/ui/use-toast'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Spinner } from '@/components/ui/spinner'
import { EvaluationFormFields, type EvaluationQuestion } from '@/components/evaluations/EvaluationFormFields'
import { resolveSubjects } from '@/components/evaluations/constants'
import type { Evaluation, Subject } from '@/lib/types'

interface EditEvaluationDialogProps {
  evaluation: Evaluation | null
  open: boolean
  onOpenChange: (open: boolean) => void
  onSaved: () => void
  subjects?: Subject[]
}

export function EditEvaluationDialog({ evaluation, open, onOpenChange, onSaved, subjects }: EditEvaluationDialogProps) {
  const { toast } = useToast()
  const form = useForm<CreateEvaluationInput>({ resolver: zodResolver(CreateEvaluationSchema) })
  const [statement, setStatement] = useState('')
  const [questions, setQuestions] = useState<EvaluationQuestion[]>([])
  const [isSaving, setIsSaving] = useState(false)

  useEffect(() => {
    form.setValue('statement', statement, { shouldValidate: true, shouldDirty: true })
  }, [statement, form])

  useEffect(() => {
    form.setValue('questions', questions as CreateEvaluationInput['questions'], { shouldValidate: true, shouldDirty: true })
  }, [questions, form])

  useEffect(() => {
    if (!evaluation || !open) return
    const ext = evaluation as Evaluation & { statement?: string; questions?: EvaluationQuestion[] }
    form.reset({
      title: evaluation.title,
      type: evaluation.type,
      date: evaluation.date,
      coefficient: evaluation.coefficient,
      subjectId: evaluation.subjectId,
    })
    setStatement(ext.statement ?? '')
    setQuestions(ext.questions ?? [])
  }, [evaluation, open, form])

  async function onSubmit(data: CreateEvaluationInput) {
    if (!evaluation?.id) return

    const subject = resolveSubjects(subjects).find(s => s.id === data.subjectId)
    if (!subject) {
      form.setError('subjectId', { type: 'manual', message: 'Matière requise' })
      toast({ title: 'Champs manquants', description: 'Sélectionnez une matière.', variant: 'destructive' })
      return
    }

    const payload = {
      ...data,
      classId: subject.classId,
      statement,
      questions: questions.length > 0 ? questions : undefined,
    }

    setIsSaving(true)
    try {
      CreateEvaluationSchema.parse(payload)
      await updateEvaluation(evaluation.id, payload as Partial<Evaluation>)
      toast({ title: 'Évaluation mise à jour', description: 'Les modifications ont été enregistrées.' })
      onOpenChange(false)
      onSaved()
    } catch (error) {
      if (error instanceof ZodError) {
        for (const issue of error.issues) {
          const path = issue.path?.[0] as keyof CreateEvaluationInput | undefined
          if (path) form.setError(path, { type: 'validation', message: issue.message })
        }
        toast({ title: 'Erreur de validation', description: 'Veuillez corriger les champs indiqués.', variant: 'destructive' })
      } else {
        const message = error instanceof Error ? error.message : 'Erreur'
        toast({ title: 'Erreur', description: message, variant: 'destructive' })
      }
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-full sm:max-w-2xl md:max-w-4xl lg:max-w-6xl">
        <DialogHeader>
          <DialogTitle className="font-display font-semibold text-stone-900">
            Modifier l&apos;évaluation
          </DialogTitle>
        </DialogHeader>

        {evaluation && (
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <EvaluationFormFields
              form={form}
              subjects={subjects}
              statement={statement}
              onStatementChange={setStatement}
              questions={questions}
              onQuestionsChange={setQuestions}
            />
            <Button
              type="submit"
              disabled={isSaving}
              className="w-full bg-amber-400 hover:bg-amber-500 text-white flex items-center justify-center gap-2"
            >
              {isSaving ? (<><Spinner className="h-4 w-4" />Enregistrement…</>) : 'Enregistrer'}
            </Button>
          </form>
        )}
      </DialogContent>
    </Dialog>
  )
}

export default EditEvaluationDialog
