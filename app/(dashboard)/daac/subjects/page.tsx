'use client'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useClasses } from '@/lib/hooks/useClasses'
import { useUsers } from '@/lib/hooks/useUsers'
import { createSubject, getSubjectsByClass, deleteSubject } from '@/lib/firebase/firestore'
import CreateSubjectSchema, { type CreateSubjectInput } from '@/lib/schemas/subject.schema'
import { PageHeader } from '@/components/shared/PageHeader'
import { EmptyState } from '@/components/shared/EmptyState'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger,
} from '@/components/ui/dialog'
import ConfirmDialog from '@/components/shared/ConfirmDialog'
import EditSubjectDialog from '@/components/subjects/EditSubjectDialog'
// Use native form fields instead of missing UI form wrapper
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select'
import { useToast } from '@/components/ui/use-toast'
import { useState, useEffect } from 'react'
import { BookOpen } from 'lucide-react'

export default function DAACSubjectsPage() {
  const { classes, loading: classesLoading, refresh } = useClasses()
  const { users } = useUsers()
  const { toast } = useToast()
  const [open, setOpen] = useState(false)
  const [subjects, setSubjects] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const pageSize = 10

  const form = useForm<CreateSubjectInput>({ resolver: zodResolver(CreateSubjectSchema) })

  useEffect(() => {
    // load all subjects for display - simple approach: fetch per class
    setLoading(true)
    Promise.all(classes.map(c => getSubjectsByClass(c.id))).then(results => {
      setSubjects(results.flat())
    }).finally(() => setLoading(false))
  }, [classes])

  async function onSubmit(data: CreateSubjectInput) {
    try {
      await createSubject(data)
      toast({ title: 'Matière créée' })
      form.reset()
      setOpen(false)
      refresh()
      
      // Reload subjects manually
      const newSubjects = await Promise.all(classes.map(c => getSubjectsByClass(c.id)))
      setSubjects(newSubjects.flat())
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Erreur'
      toast({ title: 'Erreur', description: message, variant: 'destructive' })
    }
  }

  async function handleDelete(subjectId: string) {
    try {
      await deleteSubject(subjectId)
      toast({ title: 'Matière supprimée' })
      setSubjects(subjects.filter(s => s.id !== subjectId))
    } catch (e) {
      toast({ title: 'Erreur', description: e instanceof Error ? e.message : 'Erreur', variant: 'destructive' })
    }
  }

  const teachers = users.filter(u => u.role === 'teacher')

  const filteredSubjects = subjects.filter(s => 
    s.name.toLowerCase().includes(search.toLowerCase()) || 
    s.code.toLowerCase().includes(search.toLowerCase())
  )
  const totalPages = Math.max(1, Math.ceil(filteredSubjects.length / pageSize))
  const start = (page - 1) * pageSize
  const pageItems = filteredSubjects.slice(start, start + pageSize)

  function goToPage(n: number) {
    setPage(Math.max(1, Math.min(totalPages, n)))
  }

  return (
    <div>
      <PageHeader title="Matières" subtitle="Gestion des matières" action={(
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button className="bg-amber-400 hover:bg-amber-500 text-white font-sans font-medium gap-2">
              Nouvelle matière
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle className="font-display font-semibold text-stone-900">
                Créer une matière
              </DialogTitle>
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

                <Button type="submit" className="w-full bg-amber-400 hover:bg-amber-500 text-white font-sans">
                  Créer
                </Button>
              </form>
          </DialogContent>
        </Dialog>
      )} />

      <div className="mb-6 flex justify-between items-center gap-4">
        <Input 
          placeholder="Rechercher une matière (nom, code)..." 
          value={search}
          onChange={e => { setSearch(e.target.value); setPage(1); }}
          className="max-w-sm"
        />
      </div>

      {loading || classesLoading ? (
        <p className="font-sans text-sm text-stone-400">Chargement…</p>
      ) : subjects.length === 0 ? (
        <EmptyState icon={<BookOpen size={40} />} title="Aucune matière" description="Créez la première matière." />
      ) : (
        <>
        <div className="overflow-x-auto rounded-xl bg-white border border-stone-200">
          <table className="w-full min-w-[640px]">
            <thead>
              <tr className="border-b border-stone-200 bg-stone-50">
                {['Nom', 'Code', 'Coefficient', 'Classe', 'Enseignant', 'Actions'].map(h => (
                  <th key={h} className="text-left px-4 py-3 text-xs text-stone-500">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {pageItems.map(s => {
                const classe = classes.find(c => c.id === s.classId)
                const teacher = users.find(u => u.uid === s.teacherId)
                return (
                  <tr key={s.id} className="hover:bg-stone-50/50">
                    <td className="px-4 py-3 text-sm">{s.name}</td>
                    <td className="px-4 py-3 text-sm">{s.code}</td>
                    <td className="px-4 py-3 text-sm">{s.coefficient}</td>
                    <td className="px-4 py-3 text-sm">{classe?.name ?? '-'}</td>
                    <td className="px-4 py-3 text-sm">{teacher?.displayName ?? '-'}</td>
                    <td className="px-4 py-3 text-sm">
                      <div className="flex items-center gap-2">
                        <EditSubjectDialog 
                          subject={s} 
                          classes={classes} 
                          teachers={teachers} 
                          onSaved={async () => {
                            const newSubjects = await Promise.all(classes.map(c => getSubjectsByClass(c.id)))
                            setSubjects(newSubjects.flat())
                          }} 
                        />
                        <ConfirmDialog title="Supprimer la matière" description="Cette action supprimera la matière." onConfirm={() => handleDelete(s.id)}>
                          <Button variant="destructive" size="sm">Supprimer</Button>
                        </ConfirmDialog>
                      </div>
                    </td>
                  </tr>
                )
              })}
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
      </>
      )}
    </div>
  )
}
