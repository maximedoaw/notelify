import { z } from 'zod'

const ChoiceSchema = z.object({
  text: z.string().min(1, 'Choix requis'),
  correct: z.boolean(),
})

const QuestionSchema = z.object({
  text: z.string().min(1, 'Question requise'),
  choices: z.array(ChoiceSchema).min(2, 'Au moins deux choix'),
})

export const CreateEvaluationSchema = z.object({
  title: z.string().min(2, 'Minimum 2 caractères'),
  type: z.enum(['devoir', 'examen', 'tp', 'projet']),
  date: z.string().min(1, 'Date requise'),
  coefficient: z.number().min(0.5).max(10),
  subjectId: z.string().min(1, 'Matière requise'),
  statement: z.string().optional(),
  questions: z.array(QuestionSchema).optional(),
})
.refine((data) => {
  if (!data.questions) return true
  return data.questions.every(q => q.choices.some(c => c.correct))
}, { message: 'Chaque question doit avoir au moins une réponse correcte', path: ['questions'] })

export type CreateEvaluationInput = z.infer<typeof CreateEvaluationSchema>

export default CreateEvaluationSchema
