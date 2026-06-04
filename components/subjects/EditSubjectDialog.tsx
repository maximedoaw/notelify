'use client'
import { useState, useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { UpdateSubjectSchema, type UpdateSubjectInput } from '@/lib/schemas/subject.schema'
import { updateSubject } from '@/lib/firebase/firestore'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { useToast } from '@/components/ui/use-toast'
import type { Subject as SubjectType, Class as ClassType, UserProfile } from '@/lib/types'

interface EditSubjectDialogProps {
  subject: SubjectType
  classes: ClassType[]
  teachers: UserProfile[]
  onSaved: () => void
}

export function EditSubjectDialog({ subject, classes, teachers, onSaved }: EditSubjectDialogProps) {
  const [open, setOpen] = useState(false)
  const { toast } = useToast()
  const form = useForm<UpdateSubjectInput>({ 
    resolver: zodResolver(UpdateSubjectSchema),
    defaultValues: { 
      name: subject.name, 
      code: subject.code, 
      coefficient: subject.coefficient,
      classId: subject.classId,
      teacherId: subject.teacherId
    } 
  })

  async function onSubmit(data: UpdateSubjectInput) {
    try {
      await updateSubject(subject.id, data)
      toast({ title: 'Matière mise à jour' })
      setOpen(false)
      onSaved()
    } catch (e) {
      toast({ title: 'Erreur', description: e instanceof Error ? e.message : 'Erreur', variant: 'destructive' })
    }
  }

  useEffect(() => { 
    form.reset({ 
      name: subject.name, 
      code: subject.code, 
      coefficient: subject.coefficient,
      classId: subject.classId,
      teacherId: subject.teacherId
    }) 
  }, [subject, form])

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="sm">Modifier</Button>
      </DialogTrigger>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>Modifier la matière</DialogTitle>
        </DialogHeader>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className="block text-xs text-stone-500 mb-1">Nom</label>
            <Input {...form.register('name')} />
            <p className="text-xs text-red-600 mt-1">{(form.formState.errors as any).name?.message}</p>
          </div>
          <div>
            <label className="block text-xs text-stone-500 mb-1">Code</label>
            <Input {...form.register('code')} />
            <p className="text-xs text-red-600 mt-1">{(form.formState.errors as any).code?.message}</p>
          </div>
          <div>
            <label className="block text-xs text-stone-500 mb-1">Coefficient</label>
            <Input {...form.register('coefficient', { valueAsNumber: true })} type="number" />
            <p className="text-xs text-red-600 mt-1">{(form.formState.errors as any).coefficient?.message}</p>
          </div>
          <div>
            <label className="block text-xs text-stone-500 mb-1">Classe</label>
            <select {...form.register('classId')} className="w-full border border-stone-200 rounded px-2 py-1">
              <option value="" disabled>Sélectionner une classe</option>
              {classes.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <p className="text-xs text-red-600 mt-1">{(form.formState.errors as any).classId?.message}</p>
          </div>
          <div>
            <label className="block text-xs text-stone-500 mb-1">Enseignant</label>
            <select {...form.register('teacherId')} className="w-full border border-stone-200 rounded px-2 py-1">
              <option value="" disabled>Sélectionner un enseignant</option>
              {teachers.map(t => <option key={t.uid} value={t.uid}>{t.displayName}</option>)}
            </select>
            <p className="text-xs text-red-600 mt-1">{(form.formState.errors as any).teacherId?.message}</p>
          </div>
          <div className="flex justify-end">
            <Button type="submit" disabled={form.formState.isSubmitting} className="bg-amber-400 hover:bg-amber-500 text-white font-sans">
              {form.formState.isSubmitting ? 'Enregistrement…' : 'Enregistrer'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export default EditSubjectDialog
