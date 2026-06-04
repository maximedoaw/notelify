"use client"

import React, { useCallback, useState } from 'react'
import Link from 'next/link'
import { ClipboardList, Pencil, Trash2 } from 'lucide-react'
import { PageHeader } from '@/components/shared/PageHeader'
import CreateEvaluationDialog from '@/components/evaluations/CreateEvaluationDialog'
import EditEvaluationDialog from '@/components/evaluations/EditEvaluationDialog'
import { useEvaluations } from '@/lib/hooks/useEvaluations'
import { useTeacherSubjects } from '@/lib/hooks/useTeacherSubjects'
import { usePaginatedSearch } from '@/lib/hooks/usePaginatedSearch'
import { deleteEvaluation } from '@/lib/firebase/firestore'
import { SearchBar } from '@/components/shared/SearchBar'
import { TablePagination } from '@/components/shared/TablePagination'
import { StatusBadge } from '@/components/shared/StatusBadge'
import ConfirmDialog from '@/components/shared/ConfirmDialog'
import { Button } from '@/components/ui/button'
import { Empty, EmptyHeader, EmptyMedia, EmptyTitle, EmptyDescription } from '@/components/ui/empty'
import { EVALUATION_TYPE_LABELS, getSubjectName } from '@/components/evaluations/constants'
import type { Evaluation } from '@/lib/types'

function formatDate(date: string) {
  try {
    return new Date(date).toLocaleDateString('fr-FR')
  } catch {
    return date
  }
}

export default function TeacherEvaluationsPage() {
  const { evaluations, loading, refresh } = useEvaluations()
  const { subjects, loading: subjectsLoading } = useTeacherSubjects()
  const [editing, setEditing] = useState<Evaluation | null>(null)
  const [editOpen, setEditOpen] = useState(false)

  const filterEvaluations = useCallback((ev: Evaluation, query: string) => {
    const haystack = [
      ev.title,
      EVALUATION_TYPE_LABELS[ev.type] ?? ev.type,
      getSubjectName(ev.subjectId, subjects),
      ev.status,
      ev.date,
      String(ev.coefficient),
    ].join(' ').toLowerCase()
    return haystack.includes(query)
  }, [subjects])

  const {
    search,
    setSearch,
    paginated,
    page,
    setPage,
    totalPages,
    totalCount,
    rangeStart,
    rangeEnd,
  } = usePaginatedSearch(evaluations, filterEvaluations)

  function openEdit(ev: Evaluation) {
    setEditing(ev)
    setEditOpen(true)
  }

  return (
    <div className="space-y-4">
      <PageHeader
        title="Évaluations"
        subtitle="Vos évaluations"
        action={<CreateEvaluationDialog subjects={subjects} onCreated={refresh} />}
      />

      {!loading && evaluations.length > 0 && (
        <SearchBar
          value={search}
          onChange={setSearch}
          placeholder="Rechercher une évaluation…"
        />
      )}

      {loading || subjectsLoading ? (
        <p className="text-sm text-stone-400">Chargement…</p>
      ) : evaluations.length === 0 ? (
        <Empty>
          <EmptyHeader>
            <EmptyMedia variant="icon"><ClipboardList size={40} /></EmptyMedia>
            <EmptyTitle>Aucune évaluation</EmptyTitle>
            <EmptyDescription>
              {subjects.length === 0
                ? 'Aucune matière ne vous a encore été assignée par le DAAC.'
                : 'Créez votre première évaluation pour commencer.'}
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : paginated.length === 0 ? (
        <p className="font-sans text-sm text-stone-400">Aucun résultat pour « {search} ».</p>
      ) : (
        <div className="bg-white border border-stone-200 rounded-xl shadow-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px]">
              <thead>
                <tr className="border-b border-stone-200 bg-stone-50">
                  <th className="px-3 sm:px-4 py-3 text-left text-xs font-medium text-stone-400 font-sans uppercase tracking-wide">Titre</th>
                  <th className="hidden md:table-cell px-4 py-3 text-left text-xs font-medium text-stone-400 font-sans uppercase tracking-wide">Type</th>
                  <th className="hidden lg:table-cell px-4 py-3 text-left text-xs font-medium text-stone-400 font-sans uppercase tracking-wide">Matière</th>
                  <th className="px-3 sm:px-4 py-3 text-left text-xs font-medium text-stone-400 font-sans uppercase tracking-wide">Date</th>
                  <th className="hidden sm:table-cell px-4 py-3 text-left text-xs font-medium text-stone-400 font-sans uppercase tracking-wide">Coeff.</th>
                  <th className="px-3 sm:px-4 py-3 text-left text-xs font-medium text-stone-400 font-sans uppercase tracking-wide">Statut</th>
                  <th className="px-3 sm:px-4 py-3 text-right text-xs font-medium text-stone-400 font-sans uppercase tracking-wide">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {paginated.map(ev => (
                  <tr key={ev.id} className="hover:bg-stone-50/50">
                    <td className="px-3 sm:px-4 py-3 font-sans text-sm text-stone-700 font-medium max-w-[180px] sm:max-w-none truncate">
                      {ev.title}
                      <span className="md:hidden block text-xs font-normal text-stone-400 mt-0.5">
                        {EVALUATION_TYPE_LABELS[ev.type]} · {getSubjectName(ev.subjectId, subjects)}
                      </span>
                    </td>
                    <td className="hidden md:table-cell px-4 py-3 font-sans text-sm text-stone-500">
                      {EVALUATION_TYPE_LABELS[ev.type] ?? ev.type}
                    </td>
                    <td className="hidden lg:table-cell px-4 py-3 font-sans text-sm text-stone-500">
                      {getSubjectName(ev.subjectId, subjects)}
                    </td>
                    <td className="px-3 sm:px-4 py-3 font-sans text-sm text-stone-500 whitespace-nowrap">
                      {formatDate(ev.date)}
                    </td>
                    <td className="hidden sm:table-cell px-4 py-3 font-sans text-sm text-stone-500">
                      {ev.coefficient}
                    </td>
                    <td className="px-3 sm:px-4 py-3">
                      <StatusBadge status={ev.status} />
                    </td>
                    <td className="px-3 sm:px-4 py-3">
                      <div className="flex items-center justify-end gap-1 flex-wrap">
                        <Button variant="ghost" size="sm" className="font-sans text-xs" asChild>
                          <Link href={`/teacher/grades/${ev.id}`}>Notes</Link>
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="font-sans text-xs text-stone-500 hover:text-stone-700"
                          onClick={() => openEdit(ev)}
                          disabled={ev.status === 'validated' || ev.status === 'submitted'}
                        >
                          <Pencil className="size-3.5 sm:mr-1" />
                          <span className="hidden sm:inline">Modifier</span>
                        </Button>
                        <ConfirmDialog
                          title="Supprimer l'évaluation"
                          description={`« ${ev.title} » sera définitivement supprimée.`}
                          onConfirm={async () => { if (ev.id) { await deleteEvaluation(ev.id); refresh() } }}
                        >
                          <Button
                            variant="ghost"
                            size="sm"
                            className="font-sans text-xs text-red-600 hover:text-red-700"
                            disabled={ev.status === 'validated' || ev.status === 'submitted'}
                          >
                            <Trash2 className="size-3.5" />
                            <span className="hidden sm:inline ml-1">Suppr.</span>
                          </Button>
                        </ConfirmDialog>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="px-3 sm:px-4 pb-4 border-t border-stone-100">
            <TablePagination
              page={page}
              totalPages={totalPages}
              onPageChange={setPage}
              rangeStart={rangeStart}
              rangeEnd={rangeEnd}
              totalCount={totalCount}
            />
          </div>
        </div>
      )}

      <EditEvaluationDialog
        evaluation={editing}
        open={editOpen}
        onOpenChange={open => {
          setEditOpen(open)
          if (!open) setEditing(null)
        }}
        onSaved={refresh}
        subjects={subjects}
      />
    </div>
  )
}

