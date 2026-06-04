'use client'
import { useState } from 'react'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { useUsers } from '@/lib/hooks/useUsers'
import { unenrollStudent } from '@/lib/firebase/firestore'
import { useToast } from '@/components/ui/use-toast'
import type { Class } from '@/lib/types'

interface ManageStudentsDialogProps {
  classe: Class
  onChanged: () => void
}

export function ManageStudentsDialog({ classe, onChanged }: ManageStudentsDialogProps) {
  const [open, setOpen] = useState(false)
  const { users } = useUsers()
  const { toast } = useToast()
  const students = users.filter(u => u.role === 'student' && u.classId === classe.id)

  async function handleUnassign(uid: string) {
    try {
      await unenrollStudent(classe.id, uid)
      toast({ title: 'Étudiant désaffecté' })
      onChanged()
    } catch (e) {
      toast({ title: 'Erreur', description: e instanceof Error ? e.message : 'Erreur', variant: 'destructive' })
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="sm">Gérer</Button>
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Étudiants — {classe.name}</DialogTitle>
        </DialogHeader>
        <div className="space-y-2">
          {students.length === 0 ? (
            <p className="text-sm text-stone-400">Aucun étudiant inscrit</p>
          ) : (
            students.map(s => (
              <div key={s.uid} className="flex items-center justify-between bg-white border border-stone-100 p-2 rounded">
                <div>
                  <p className="font-sans text-sm font-medium">{s.displayName}</p>
                  <p className="font-sans text-xs text-stone-400">{s.email}</p>
                </div>
                <Button variant="destructive" size="sm" onClick={() => handleUnassign(s.uid)}>Désaffecter</Button>
              </div>
            ))
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}

export default ManageStudentsDialog
