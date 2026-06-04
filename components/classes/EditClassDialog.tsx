'use client'
import { useState, useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { UpdateClassSchema } from '@/lib/schemas/class.schema'
import { updateClass } from '@/lib/firebase/firestore'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { useToast } from '@/components/ui/use-toast'
import type { Class as ClassType } from '@/lib/types'

interface EditClassDialogProps {
  classe: ClassType
  onSaved: () => void
}

export function EditClassDialog({ classe, onSaved }: EditClassDialogProps) {
  const [open, setOpen] = useState(false)
  const { toast } = useToast()
  const form = useForm({ defaultValues: { name: classe.name, level: classe.level, year: classe.year } })

  async function onSubmit(data: any) {
    try {
      await updateClass(classe.id, data)
      toast({ title: 'Classe mise à jour' })
      setOpen(false)
      onSaved()
    } catch (e) {
      toast({ title: 'Erreur', description: e instanceof Error ? e.message : 'Erreur', variant: 'destructive' })
    }
  }

  useEffect(() => { form.reset({ name: classe.name, level: classe.level, year: classe.year }) }, [classe])

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="sm">Modifier</Button>
      </DialogTrigger>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>Modifier la classe</DialogTitle>
        </DialogHeader>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className="block text-xs text-stone-500 mb-1">Nom</label>
            <Input {...form.register('name')} />
          </div>
          <div>
            <label className="block text-xs text-stone-500 mb-1">Niveau</label>
            <Input {...form.register('level')} />
          </div>
          <div>
            <label className="block text-xs text-stone-500 mb-1">Année</label>
            <Input {...form.register('year')} />
          </div>
          <div className="flex justify-end">
            <Button type="submit" className="bg-amber-400 text-white">Enregistrer</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export default EditClassDialog
