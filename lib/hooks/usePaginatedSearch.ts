"use client"

import { useEffect, useMemo, useState } from 'react'

export const PAGE_SIZE = 10

export function usePaginatedSearch<T>(
  items: T[],
  filterFn: (item: T, query: string) => boolean,
  pageSize: number = PAGE_SIZE,
) {
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return items
    return items.filter(item => filterFn(item, q))
  }, [items, search, filterFn])

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize))

  useEffect(() => {
    setPage(1)
  }, [search])

  useEffect(() => {
    if (page > totalPages) setPage(totalPages)
  }, [page, totalPages])

  const paginated = useMemo(() => {
    const safePage = Math.min(page, totalPages)
    const start = (safePage - 1) * pageSize
    return filtered.slice(start, start + pageSize)
  }, [filtered, page, totalPages, pageSize])

  const safePage = Math.min(page, totalPages)
  const rangeStart = filtered.length === 0 ? 0 : (safePage - 1) * pageSize + 1
  const rangeEnd = Math.min(safePage * pageSize, filtered.length)

  return {
    search,
    setSearch,
    page: safePage,
    setPage,
    filtered,
    paginated,
    totalPages,
    totalCount: filtered.length,
    pageSize,
    rangeStart,
    rangeEnd,
  }
}
