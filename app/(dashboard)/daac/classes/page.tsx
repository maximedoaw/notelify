'use client'
import { useForm }     from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Plus }        from 'lucide-react'
import { useClasses }  from '@/lib/hooks/useClasses'
import { useUsers }    from '@/lib/hooks/useUsers'
import { createClass } from '@/lib/firebase/firestore'
import { CreateClassSchema, type CreateClassInput } from '@/lib/schemas/class.schema'
import { EnrollStudentDialog } from '@/components/classes/EnrollStudentDialog'
import EditClassDialog from '@/components/classes/EditClassDialog'
import ManageStudentsDialog from '@/components/classes/ManageStudentsDialog'
import ConfirmDialog from '@/components/shared/ConfirmDialog'
import { deleteClass } from '@/lib/firebase/firestore'
import { PageHeader }          from '@/components/shared/PageHeader'
import { EmptyState }          from '@/components/shared/EmptyState'
import { Button }              from '@/components/ui/button'
import { Input }               from '@/components/ui/input'
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger,
} from '@/components/ui/dialog'
// Using native form fields instead of missing UI form wrapper
import { useToast } from '@/components/ui/use-toast'
import { BookOpen } from 'lucide-react'
import { useState }  from 'react'

export default function DAACClassesPage() {
  const { classes, loading, refresh } = useClasses()
  const { users }                     = useUsers()
  const { toast }                     = useToast()
  const [open, setOpen]               = useState(false)
  const [search, setSearch]           = useState('')

  const form = useForm<CreateClassInput>({ resolver: zodResolver(CreateClassSchema) })

  const unassignedStudents = users.filter(u => u.role === 'student' && !u.classId)

  async function onSubmit(data: CreateClassInput) {
    try {
      await createClass({ ...data, year: data.year })
      toast({ title: 'Classe créée' })
      form.reset()
      setOpen(false)
      refresh()
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Erreur'
      toast({ title: 'Erreur', description: message, variant: 'destructive' })
    }
  }

  const CreateButton = (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="bg-amber-400 hover:bg-amber-500 text-white font-sans font-medium gap-2">
          <Plus size={16} />Nouvelle classe
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle className="font-display font-semibold text-stone-900">
            Créer une classe
          </DialogTitle>
        </DialogHeader>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          {(['name', 'level', 'year'] as const).map(field => (
            <div key={field}>
              <label className="block text-xs text-stone-500 mb-1 capitalize">
                {field === 'name' ? 'Nom' : field === 'level' ? 'Niveau' : 'Année académique'}
              </label>
              <Input {...form.register(field)} placeholder={field === 'year' ? '2024-2025' : ''}
                className="w-full border-stone-200 focus-visible:ring-amber-400/30" />
              <p className="text-xs text-red-600 mt-1">{(form.formState.errors as any)[field]?.message}</p>
            </div>
          ))}
          <Button type="submit" disabled={form.formState.isSubmitting}
                  className="w-full bg-amber-400 hover:bg-amber-500 text-white font-sans">
            {form.formState.isSubmitting ? 'Création…' : 'Créer'}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  )

  const [page, setPage] = useState(1)
  const pageSize = 10

  const filteredClasses = classes.filter(c => 
    c.name.toLowerCase().includes(search.toLowerCase()) || 
    c.level.toLowerCase().includes(search.toLowerCase()) || 
    c.year.toLowerCase().includes(search.toLowerCase())
  )

  const totalPages = Math.max(1, Math.ceil(filteredClasses.length / pageSize))

  function goToPage(n: number) {
    setPage(Math.max(1, Math.min(totalPages, n)))
  }

  async function handleDelete(classId: string) {
    try {
      await deleteClass(classId)
      toast({ title: 'Classe supprimée' })
      refresh()
    } catch (e) {
      toast({ title: 'Erreur', description: e instanceof Error ? e.message : 'Erreur', variant: 'destructive' })
    }
  }

  const start = (page - 1) * pageSize
  const pageItems = filteredClasses.slice(start, start + pageSize)

  return (
    <div>
      <PageHeader title="Classes" subtitle="Gestion des promotions" action={CreateButton} />

      {loading ? (
        <p className="font-sans text-sm text-stone-400">Chargement…</p>
      ) : classes.length === 0 ? (
        <EmptyState icon={<BookOpen size={40} />} title="Aucune classe"
                    description="Créez la première classe pour commencer." />
      ) : (
        <div>
          <div className="mb-6 flex justify-between items-center gap-4">
            <Input 
              placeholder="Rechercher une classe (nom, niveau, année)..." 
              value={search}
              onChange={e => { setSearch(e.target.value); setPage(1); }}
              className="max-w-sm"
            />
          </div>
          <div className="overflow-x-auto rounded-xl bg-white border border-stone-200">
            <table className="w-full min-w-[640px]">
              <thead>
                <tr className="border-b border-stone-200 bg-stone-50">
                  {['Nom', 'Niveau', 'Année', 'Étudiants', 'Actions'].map(h => (
                    <th key={h} className="text-left px-4 py-3 text-xs text-stone-500">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {pageItems.map(c => (
                  <tr key={c.id} className="hover:bg-stone-50/50">
                    <td className="px-4 py-3 text-sm">{c.name}</td>
                    <td className="px-4 py-3 text-sm">{c.level}</td>
                    <td className="px-4 py-3 text-sm">{c.year}</td>
                    <td className="px-4 py-3 text-sm">{c.studentIds.length}</td>
                    <td className="px-4 py-3 text-sm">
                      <div className="flex items-center gap-2">
                        <EnrollStudentDialog classId={c.id} students={unassignedStudents} onEnrolled={refresh} />
                        <ManageStudentsDialog classe={c} onChanged={refresh} />
                        <EditClassDialog classe={c} onSaved={refresh} />
                        <ConfirmDialog title="Supprimer la classe" description="Cette action supprimera la classe et désaffectera les étudiants." onConfirm={() => handleDelete(c.id)}>
                          <Button variant="destructive" size="sm">Supprimer</Button>
                        </ConfirmDialog>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-4 flex items-center justify-between">
            <div className="text-sm text-stone-500">Page {page} / {totalPages}</div>
            <div className="flex gap-2">
              <Button onClick={() => goToPage(page - 1)} disabled={page === 1}>Préc.</Button>
              <Button onClick={() => goToPage(page + 1)} disabled={page === totalPages}>Suiv.</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
