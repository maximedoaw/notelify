import { z } from 'zod'

export const CreateClassSchema = z.object({
  name:  z.string().min(2, 'Minimum 2 caractères'),
  level: z.string().min(1, 'Niveau requis'),
  year:  z.string().min(4, 'Année académique requise'),
})
export type CreateClassInput = z.infer<typeof CreateClassSchema>

export default CreateClassSchema
