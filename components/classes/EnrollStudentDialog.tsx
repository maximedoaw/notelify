'use client'
import { useState } from 'react'
import { useForm }  from 'react-hook-form'
import { z }        from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { enrollStudent } from '@/lib/firebase/firestore'
import { Button } from '@/components/ui/button'
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger,
} from '@/components/ui/dialog'
// Replaced missing UI form wrapper with native form markup
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select'
import { useToast } from '@/components/ui/use-toast'
import type { UserProfile } from '@/lib/types'

const EnrollSchema = z.object({ studentId: z.string().min(1, 'Étudiant requis') })
type EnrollInput   = z.infer<typeof EnrollSchema>

interface EnrollStudentDialogProps {
  classId:   string
  students:  UserProfile[]   // étudiants sans classe
  onEnrolled: () => void
}

export function EnrollStudentDialog({ classId, students, onEnrolled }: EnrollStudentDialogProps) {
  const [open, setOpen] = useState(false)
  const { toast }       = useToast()
  const form = useForm<EnrollInput>({ resolver: zodResolver(EnrollSchema) })

  async function onSubmit({ studentId }: EnrollInput) {
    try {
      await enrollStudent(classId, studentId)
      toast({ title: 'Étudiant inscrit' })
      form.reset()
      setOpen(false)
      onEnrolled()
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Erreur'
      toast({ title: 'Erreur', description: message, variant: 'destructive' })
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="sm"
                className="font-sans text-xs text-stone-500 hover:text-stone-700">
          + Inscrire
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle className="font-display font-semibold text-stone-900">
            Inscrire un étudiant
          </DialogTitle>
        </DialogHeader>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className="block text-xs text-stone-500 mb-1">Étudiant</label>
            <select
              {...form.register('studentId')}
              className="w-full border border-stone-200 rounded px-2 py-1"
              defaultValue=""
            >
              <option value="" disabled>Sélectionner un étudiant</option>
              {students.map(s => (
                <option key={s.uid} value={s.uid}>{s.displayName}</option>
              ))}
            </select>
            <p className="text-xs text-red-600 mt-1">{(form.formState.errors as any).studentId?.message}</p>
          </div>
          <Button type="submit" disabled={form.formState.isSubmitting}
                  className="w-full bg-amber-400 hover:bg-amber-500 text-white font-sans">
            {form.formState.isSubmitting ? 'Inscription…' : 'Inscrire'}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export default EnrollStudentDialog
