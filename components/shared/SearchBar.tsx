"use client"

import { Search } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'

interface SearchBarProps {
  value: string
  onChange: (value: string) => void
  placeholder?: string
  className?: string
}

export function SearchBar({ value, onChange, placeholder = 'Rechercher…', className }: SearchBarProps) {
  return (
    <div className={cn('relative w-full sm:max-w-sm', className)}>
      <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-stone-400 pointer-events-none" />
      <Input
        value={value}
        onChange={e => onChange(e.target.value)}
        placeholder={placeholder}
        className="pl-9 border-stone-200 bg-white font-sans"
        aria-label={placeholder}
      />
    </div>
  )
}

export default SearchBar
