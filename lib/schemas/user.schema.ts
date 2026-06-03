import { z } from 'zod'

export const CreateUserSchema = z.object({
  displayName: z.string().min(3, 'Nom trop court'),
  email: z.string().email('Email invalide'),
  password: z.string().min(6, 'Mot de passe trop court'),
  role: z.enum(['dsi', 'daac', 'teacher', 'student']),
  classId: z.string().optional().nullable(),
})
.refine((data) => data.role !== 'student' || !!data.classId, {
  message: 'Classe requise pour un étudiant',
  path: ['classId'],
})

export type CreateUserInput = z.infer<typeof CreateUserSchema>

export default CreateUserSchema
