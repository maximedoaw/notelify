"use client"

import React, { useCallback } from 'react'
import { useUsers } from '@/lib/hooks/useUsers'
import { setUserActive } from '@/lib/firebase/firestore'
import CreateUserDialog from '@/components/users/CreateUserDialog'
import { PageHeader } from '@/components/shared/PageHeader'
import { SearchBar } from '@/components/shared/SearchBar'
import { TablePagination } from '@/components/shared/TablePagination'
import { usePaginatedSearch } from '@/lib/hooks/usePaginatedSearch'
import { Empty, EmptyHeader, EmptyMedia, EmptyTitle, EmptyDescription } from '@/components/ui/empty'
import ConfirmDialog from '@/components/shared/ConfirmDialog'
import { Button } from '@/components/ui/button'
import { Users as UsersIcon } from 'lucide-react'
import type { UserProfile } from '@/lib/types'

const ROLE_LABELS: Record<string, string> = {
  dsi: 'DSI',
  daac: 'DAAC',
  teacher: 'Enseignant',
  student: 'Élève',
}

export default function DSIUsersPage() {
  const { users, loading, refresh } = useUsers()

  const filterUsers = useCallback((user: UserProfile, query: string) => {
    const haystack = [
      user.displayName,
      user.email,
      user.role,
      ROLE_LABELS[user.role] ?? user.role,
      user.active ? 'actif' : 'inactif',
    ].join(' ').toLowerCase()
    return haystack.includes(query)
  }, [])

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
  } = usePaginatedSearch(users, filterUsers)

  async function handleToggle(uid: string, currentlyActive: boolean) {
    try {
      await setUserActive(uid, !currentlyActive)
      refresh()
    } catch (err) {
      console.error(err)
    }
  }

  return (
    <div className="space-y-4">
      <PageHeader
        title="Utilisateurs"
        subtitle="Gestion des comptes de la plateforme"
        action={<CreateUserDialog onCreated={refresh} classes={[]} />}
      />

      {!loading && users.length > 0 && (
        <SearchBar
          value={search}
          onChange={setSearch}
          placeholder="Rechercher un utilisateur…"
        />
      )}

      {loading ? (
        <p className="font-sans text-sm text-stone-400">Chargement…</p>
      ) : users.length === 0 ? (
        <Empty>
          <EmptyHeader>
            <EmptyMedia variant="icon"><UsersIcon size={40} /></EmptyMedia>
            <EmptyTitle>Aucun utilisateur</EmptyTitle>
            <EmptyDescription>Créez le premier compte pour commencer.</EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : paginated.length === 0 ? (
        <p className="font-sans text-sm text-stone-400">Aucun résultat pour « {search} ».</p>
      ) : (
        <div className="bg-white border border-stone-200 rounded-xl shadow-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[520px]">
              <thead>
                <tr className="border-b border-stone-200 bg-stone-50">
                  <th className="px-3 sm:px-4 py-3 text-left text-xs font-medium text-stone-400 font-sans uppercase tracking-wide">Nom</th>
                  <th className="hidden sm:table-cell px-4 py-3 text-left text-xs font-medium text-stone-400 font-sans uppercase tracking-wide">Email</th>
                  <th className="px-3 sm:px-4 py-3 text-left text-xs font-medium text-stone-400 font-sans uppercase tracking-wide">Rôle</th>
                  <th className="hidden md:table-cell px-4 py-3 text-left text-xs font-medium text-stone-400 font-sans uppercase tracking-wide">Statut</th>
                  <th className="px-3 sm:px-4 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {paginated.map(user => (
                  <tr key={user.uid} className="hover:bg-stone-50/50">
                    <td className="px-3 sm:px-4 py-3 font-sans text-sm text-stone-700 font-medium">
                      {user.displayName}
                      <span className="sm:hidden block text-xs font-normal text-stone-400 mt-0.5 truncate max-w-[200px]">
                        {user.email}
                      </span>
                    </td>
                    <td className="hidden sm:table-cell px-4 py-3 font-sans text-sm text-stone-500">{user.email}</td>
                    <td className="px-3 sm:px-4 py-3 font-sans text-sm text-stone-500">
                      {ROLE_LABELS[user.role] ?? user.role}
                    </td>
                    <td className="hidden md:table-cell px-4 py-3">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium font-sans ${user.active ? 'bg-sage-100 text-sage-700' : 'bg-stone-100 text-stone-500'}`}>
                        {user.active ? 'Actif' : 'Inactif'}
                      </span>
                    </td>
                    <td className="px-3 sm:px-4 py-3 text-right">
                      <ConfirmDialog
                        title={user.active ? 'Désactiver le compte' : 'Activer le compte'}
                        description={user.active ? `${user.displayName} ne pourra plus se connecter.` : `${user.displayName} pourra de nouveau se connecter.`}
                        onConfirm={() => handleToggle(user.uid, user.active)}
                      >
                        <Button variant="ghost" size="sm" className="font-sans text-xs text-stone-500 hover:text-stone-700">
                          {user.active ? 'Désactiver' : 'Activer'}
                        </Button>
                      </ConfirmDialog>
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
    </div>
  )
}
