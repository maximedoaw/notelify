"use client"

import React, { useState, useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Plus } from 'lucide-react'
import { createEvaluation, initGradesForEvaluation } from '@/lib/firebase/firestore'
import CreateEvaluationSchema, { type CreateEvaluationInput } from '@/lib/schemas/evaluation.schema'
import { ZodError } from 'zod'
import { useAuth } from '@/providers/AuthProvider'
import { useToast } from '@/components/ui/use-toast'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Spinner } from '@/components/ui/spinner'
import { EvaluationFormFields, type EvaluationQuestion } from '@/components/evaluations/EvaluationFormFields'
import { resolveSubjects } from '@/components/evaluations/constants'
import type { Subject } from '@/lib/types'

interface CreateEvaluationDialogProps {
  subjects?: Subject[]
  onCreated: () => void
}

export function CreateEvaluationDialog({ subjects, onCreated }: CreateEvaluationDialogProps) {
  const [open, setOpen] = useState(false)
  const { profile, user } = useAuth()
  const { toast } = useToast()
  const teacherId = profile?.uid ?? user?.uid
  const form = useForm<CreateEvaluationInput>({ resolver: zodResolver(CreateEvaluationSchema), defaultValues: { coefficient: 1 } })
  const [statement, setStatement] = useState('')
  const [questions, setQuestions] = useState<EvaluationQuestion[]>([])
  const [isCreating, setIsCreating] = useState(false)

  useEffect(() => {
    form.setValue('statement', statement, { shouldValidate: true, shouldDirty: true })
  }, [statement, form])

  useEffect(() => {
    form.setValue('questions', questions as CreateEvaluationInput['questions'], { shouldValidate: true, shouldDirty: true })
  }, [questions, form])

  async function onSubmit(data: CreateEvaluationInput) {
    if (!teacherId) {
      toast({ title: 'Session invalide', description: 'Reconnectez-vous pour créer une évaluation.', variant: 'destructive' })
      return
    }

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

    setIsCreating(true)
    try {
      CreateEvaluationSchema.parse(payload)
      const evalId = await createEvaluation(payload as Parameters<typeof createEvaluation>[0], teacherId)
      await initGradesForEvaluation(evalId, subject.classId, teacherId, subject.id)
      toast({ title: 'Évaluation créée', description: 'Les notes sont prêtes à être saisies.' })
      form.reset({ coefficient: 1 })
      setStatement('')
      setQuestions([])
      setOpen(false)
      onCreated()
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
      setIsCreating(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="bg-amber-400 hover:bg-amber-500 text-white font-sans font-medium gap-2 w-full sm:w-auto">
          <Plus size={16} />Nouvelle évaluation
        </Button>
      </DialogTrigger>
      <DialogContent className="w-full sm:max-w-2xl md:max-w-4xl lg:max-w-6xl">
        <DialogHeader>
          <DialogTitle className="font-display font-semibold text-stone-900">Créer une évaluation</DialogTitle>
        </DialogHeader>

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <EvaluationFormFields
            form={form}
            subjects={subjects}
            statement={statement}
            onStatementChange={setStatement}
            questions={questions}
            onQuestionsChange={setQuestions}
          />
          <Button type="submit" disabled={isCreating} className="w-full bg-amber-400 hover:bg-amber-500 text-white flex items-center justify-center gap-2">
            {isCreating ? (<><Spinner className="h-4 w-4" />Création…</>) : 'Créer'}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export default CreateEvaluationDialog
