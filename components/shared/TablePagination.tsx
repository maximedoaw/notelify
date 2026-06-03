"use client"

import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationNext,
  PaginationPrevious,
} from '@/components/ui/pagination'
import { cn } from '@/lib/utils'

interface TablePaginationProps {
  page: number
  totalPages: number
  onPageChange: (page: number) => void
  rangeStart: number
  rangeEnd: number
  totalCount: number
  className?: string
}

export function TablePagination({
  page,
  totalPages,
  onPageChange,
  rangeStart,
  rangeEnd,
  totalCount,
  className,
}: TablePaginationProps) {
  if (totalCount === 0) return null

  return (
    <div className={cn('flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between pt-4', className)}>
      <p className="font-sans text-xs text-stone-500 text-center sm:text-left">
        {rangeStart}–{rangeEnd} sur {totalCount} résultat{totalCount > 1 ? 's' : ''}
      </p>

      <Pagination className="mx-0 w-full sm:w-auto justify-center sm:justify-end">
        <PaginationContent>
          <PaginationItem>
            <PaginationPrevious
              href="#"
              text="Préc."
              onClick={e => {
                e.preventDefault()
                if (page > 1) onPageChange(page - 1)
              }}
              className={cn(page <= 1 && 'pointer-events-none opacity-50')}
              aria-disabled={page <= 1}
            />
          </PaginationItem>

          <PaginationItem>
            <span className="flex h-8 min-w-8 items-center justify-center px-2 font-sans text-sm text-stone-600">
              {page} / {totalPages}
            </span>
          </PaginationItem>

          <PaginationItem>
            <PaginationNext
              href="#"
              text="Suiv."
              onClick={e => {
                e.preventDefault()
                if (page < totalPages) onPageChange(page + 1)
              }}
              className={cn(page >= totalPages && 'pointer-events-none opacity-50')}
              aria-disabled={page >= totalPages}
            />
          </PaginationItem>
        </PaginationContent>
      </Pagination>
    </div>
  )
}

export default TablePagination
