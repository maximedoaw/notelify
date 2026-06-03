import React from 'react'

export function StatusBadge({ status }: { status: string }) {
  const map: Record<string, { label: string; className: string }> = {
    draft: { label: 'Brouillon', className: 'bg-stone-100 text-stone-700' },
    open: { label: 'Ouvert', className: 'bg-sage-100 text-sage-700' },
    submitted: { label: 'Soumis', className: 'bg-amber-100 text-amber-700' },
    validated: { label: 'Validé', className: 'bg-sage-200 text-sage-800' },
    rejected: { label: 'Rejeté', className: 'bg-red-100 text-red-700' },
  }

  const item = map[status] ?? { label: status, className: 'bg-stone-100 text-stone-700' }

  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${item.className}`}>{item.label}</span>
  )
}

export default StatusBadge
