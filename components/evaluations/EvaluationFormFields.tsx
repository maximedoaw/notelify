"use client"

import React from 'react'
import { UseFormReturn } from 'react-hook-form'
import { PlusCircle, Trash2 } from 'lucide-react'
import type { CreateEvaluationInput } from '@/lib/schemas/evaluation.schema'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Field, FieldLabel, FieldError } from '@/components/ui/field'
import { LexicalEditor } from '@/components/ui/lexical-editor'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { Select, SelectTrigger, SelectContent, SelectItem, SelectValue } from '@/components/ui/select'
import type { Subject } from '@/lib/types'
import { resolveSubjects } from '@/components/evaluations/constants'

export type EvaluationQuestion = {
  text: string
  choices: Array<{ text: string; correct: boolean }>
}

interface EvaluationFormFieldsProps {
  form: UseFormReturn<CreateEvaluationInput>
  subjects?: Subject[]
  statement: string
  onStatementChange: (value: string) => void
  questions: EvaluationQuestion[]
  onQuestionsChange: React.Dispatch<React.SetStateAction<EvaluationQuestion[]>>
}

export function EvaluationFormFields({
  form,
  subjects,
  statement,
  onStatementChange,
  questions,
  onQuestionsChange,
}: EvaluationFormFieldsProps) {
  const finalSubjects = resolveSubjects(subjects)

  return (
    <div className="space-y-4 overflow-y-auto max-h-[70vh] pr-1 sm:pr-4">
      <Field>
        <FieldLabel>Titre</FieldLabel>
        <Input {...form.register('title')} placeholder="Devoir sur les algorithmes" />
        <FieldError>{form.formState.errors.title?.message as string}</FieldError>
      </Field>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Field>
          <FieldLabel>Type</FieldLabel>
          <Select
            value={form.watch('type') ?? ''}
            onValueChange={v => form.setValue('type', v as CreateEvaluationInput['type'], { shouldValidate: true })}
          >
            <SelectTrigger className="w-full"><SelectValue placeholder="Type" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="devoir">Devoir</SelectItem>
              <SelectItem value="examen">Examen</SelectItem>
              <SelectItem value="tp">TP</SelectItem>
              <SelectItem value="projet">Projet</SelectItem>
            </SelectContent>
          </Select>
          <FieldError>{form.formState.errors.type?.message as string}</FieldError>
        </Field>

        <Field>
          <FieldLabel>Coefficient</FieldLabel>
          <Input type="number" min={0.5} max={10} step={0.5} {...form.register('coefficient', { valueAsNumber: true })} />
          <FieldError>{form.formState.errors.coefficient?.message as string}</FieldError>
        </Field>
      </div>

      <Field>
        <FieldLabel>Date</FieldLabel>
        <Input type="date" {...form.register('date')} />
        <FieldError>{form.formState.errors.date?.message as string}</FieldError>
      </Field>

      <Field>
        <FieldLabel>Matière</FieldLabel>
        <Select
          value={form.watch('subjectId') ?? ''}
          onValueChange={v => form.setValue('subjectId', v, { shouldValidate: true })}
        >
          <SelectTrigger className="w-full"><SelectValue placeholder="Sélectionner une matière" /></SelectTrigger>
          <SelectContent>
            {finalSubjects.map(s => (
              <SelectItem key={s.id} value={s.id}>{s.name} ({s.code})</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <FieldError>{form.formState.errors.subjectId?.message as string}</FieldError>
      </Field>

      <Field>
        <FieldLabel>Énoncé</FieldLabel>
        <LexicalEditor value={statement} onChange={onStatementChange} placeholder="Rédigez l'énoncé de l'évaluation..." />
        <FieldError>{form.formState.errors.statement?.message as string}</FieldError>
      </Field>

      <div className="space-y-2">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <h4 className="font-medium">QCM</h4>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => onQuestionsChange(qs => [...qs, { text: '', choices: [{ text: '', correct: false }, { text: '', correct: false }] }])}
          >
            <PlusCircle /> Ajouter question
          </Button>
        </div>

        {questions.map((q, qi) => (
          <div key={qi} className="border border-stone-100 rounded-md p-3">
            <div className="flex items-start justify-between gap-2 mb-2">
              <Input
                placeholder={`Question ${qi + 1}`}
                value={q.text}
                onChange={e => onQuestionsChange(prev => prev.map((p, idx) => idx === qi ? { ...p, text: e.target.value } : p))}
              />
              <Button type="button" variant="ghost" size="icon-sm" onClick={() => onQuestionsChange(prev => prev.filter((_, idx) => idx !== qi))}>
                <Trash2 />
              </Button>
            </div>

            <div className="space-y-2">
              <RadioGroup
                value={(() => { const idx = q.choices.findIndex(c => c.correct); return idx >= 0 ? idx.toString() : '' })()}
                onValueChange={v => {
                  const ci = parseInt(v, 10)
                  if (isNaN(ci)) return
                  onQuestionsChange(prev => prev.map((p, idx) => idx === qi
                    ? { ...p, choices: p.choices.map((ch, i2) => ({ ...ch, correct: i2 === ci })) }
                    : p))
                }}
              >
                {q.choices.map((c, ci) => (
                  <div key={ci} className="flex items-center gap-2">
                    <RadioGroupItem value={ci.toString()} />
                    <Input
                      value={c.text}
                      placeholder={`Choix ${ci + 1}`}
                      onChange={e => onQuestionsChange(prev => prev.map((p, idx) => idx === qi
                        ? { ...p, choices: p.choices.map((ch, i2) => i2 === ci ? { ...ch, text: e.target.value } : ch) }
                        : p))}
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => onQuestionsChange(prev => prev.map((p, idx) => idx === qi
                        ? { ...p, choices: p.choices.filter((_, i2) => i2 !== ci) }
                        : p))}
                    >
                      <Trash2 />
                    </Button>
                  </div>
                ))}
              </RadioGroup>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => onQuestionsChange(prev => prev.map((p, idx) => idx === qi
                  ? { ...p, choices: [...p.choices, { text: '', correct: false }] }
                  : p))}
              >
                Ajouter un choix
              </Button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

export default EvaluationFormFields
