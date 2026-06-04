import { z } from 'zod'

export const CreateSubjectSchema = z.object({
  name:        z.string().min(2, 'Minimum 2 caractères'),
  code:        z.string().min(2, 'Code requis'),
  coefficient: z.number().min(0.5).max(10),
  classId:     z.string().min(1, 'Classe requise'),
  teacherId:   z.string().min(1, 'Enseignant requis'),
})
export type CreateSubjectInput = z.infer<typeof CreateSubjectSchema>

export const UpdateSubjectSchema = CreateSubjectSchema.partial()
export type UpdateSubjectInput = z.infer<typeof UpdateSubjectSchema>

export default CreateSubjectSchema
