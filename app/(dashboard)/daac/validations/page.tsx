'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { getPendingEvaluations, getEvaluationsHistory } from '@/lib/firebase/firestore'
import { PageHeader } from '@/components/shared/PageHeader'
import { EmptyState } from '@/components/shared/EmptyState'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { CheckSquare, Eye, History } from 'lucide-react'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import type { Evaluation } from '@/lib/types'

export default function DAACValidationsPage() {
  const [pending, setPending] = useState<Evaluation[]>([])
  const [history, setHistory] = useState<Evaluation[]>([])
  const [loadingPending, setLoadingPending] = useState(true)
  const [loadingHistory, setLoadingHistory] = useState(true)
  
  // History pagination and search
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const pageSize = 10

  useEffect(() => {
    setLoadingPending(true)
    getPendingEvaluations()
      .then(setPending)
      .finally(() => setLoadingPending(false))

    setLoadingHistory(true)
    getEvaluationsHistory()
      .then(setHistory)
      .finally(() => setLoadingHistory(false))
  }, [])

  const filteredHistory = history.filter(ev => 
    ev.title.toLowerCase().includes(search.toLowerCase()) || 
    ev.status.toLowerCase().includes(search.toLowerCase())
  )

  const totalPages = Math.max(1, Math.ceil(filteredHistory.length / pageSize))
  const start = (page - 1) * pageSize
  const pageItems = filteredHistory.slice(start, start + pageSize)

  function goToPage(n: number) {
    setPage(Math.max(1, Math.min(totalPages, n)))
  }

  return (
    <div>
      <PageHeader
        title="Validations"
        subtitle={`${pending.length} évaluation${pending.length > 1 ? 's' : ''} en attente`}
      />

      <Tabs defaultValue="pending" className="w-full mt-4">
        <TabsList className="mb-4">
          <TabsTrigger value="pending" className="gap-2">
            <CheckSquare size={16} /> En attente
          </TabsTrigger>
          <TabsTrigger value="history" className="gap-2">
            <History size={16} /> Historique
          </TabsTrigger>
        </TabsList>

        <TabsContent value="pending">
          {loadingPending ? (
            <p className="font-sans text-sm text-stone-400">Chargement…</p>
          ) : pending.length === 0 ? (
            <EmptyState
              icon={<CheckSquare size={40} />}
              title="Tout est à jour"
              description="Aucune évaluation en attente de validation."
            />
          ) : (
            <div className="space-y-3">
              {pending.map(ev => (
                <div
                  key={ev.id}
                  className="flex items-center justify-between bg-white border border-stone-200
                             rounded-xl shadow-card px-4 py-3 hover:border-amber-200 transition-colors"
                >
                  <div>
                    <p className="font-display font-semibold text-stone-900 text-sm">{ev.title}</p>
                    <p className="font-sans text-xs text-stone-400 mt-0.5">{new Date(ev.date).toLocaleDateString('fr-FR')}</p>
                  </div>
                  <div className="flex items-center gap-4">
                    <StatusBadge status={ev.status} />
                    <Link href={`/daac/validations/${ev.id}`}>
                      <Button size="sm" className="bg-amber-400 hover:bg-amber-500 text-white font-sans gap-2">
                        <Eye size={16} /> Examiner
                      </Button>
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="history">
          <div className="mb-6">
            <Input 
              placeholder="Rechercher dans l'historique (titre, statut)..." 
              value={search}
              onChange={e => { setSearch(e.target.value); setPage(1); }}
              className="max-w-sm"
            />
          </div>

          {loadingHistory ? (
            <p className="font-sans text-sm text-stone-400">Chargement…</p>
          ) : history.length === 0 ? (
            <EmptyState
              icon={<History size={40} />}
              title="Aucun historique"
              description="Aucune évaluation validée ou rejetée pour le moment."
            />
          ) : (
            <>
              <div className="space-y-3">
                {pageItems.map(ev => (
                  <div
                    key={ev.id}
                    className="flex items-center justify-between bg-white border border-stone-200
                               rounded-xl shadow-card px-4 py-3"
                  >
                    <div>
                      <p className="font-display font-semibold text-stone-900 text-sm">{ev.title}</p>
                      <p className="font-sans text-xs text-stone-400 mt-0.5">{new Date(ev.date).toLocaleDateString('fr-FR')}</p>
                    </div>
                    <div className="flex items-center gap-4">
                      <StatusBadge status={ev.status} />
                      <Link href={`/daac/validations/${ev.id}`}>
                        <Button variant="ghost" size="sm" className="font-sans text-xs gap-2">
                          <Eye size={16} /> Voir détails
                        </Button>
                      </Link>
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-4 flex items-center justify-between">
                <div className="text-sm text-stone-500">Page {page} / {totalPages}</div>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" onClick={() => goToPage(page - 1)} disabled={page === 1}>Préc.</Button>
                  <Button variant="outline" size="sm" onClick={() => goToPage(page + 1)} disabled={page === totalPages}>Suiv.</Button>
                </div>
              </div>
            </>
          )}
        </TabsContent>
      </Tabs>
    </div>
  )
}
