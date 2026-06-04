import { cn } from '@/lib/utils/cn'

interface StatsCardProps {
  label:      string
  value:      string | number
  sublabel?:  string
  variant?:   'default' | 'success' | 'warning' | 'danger'
}

const VARIANT_CLASSES: Record<NonNullable<StatsCardProps['variant']>, string> = {
  default: 'text-stone-900',
  success: 'text-sage-600',
  warning: 'text-amber-600',
  danger:  'text-red-600',
}

export function StatsCard({ label, value, sublabel, variant = 'default' }: StatsCardProps) {
  return (
    <div className="bg-white border border-stone-200 rounded-xl shadow-card p-4">
      <p className="font-sans text-xs text-stone-400 mb-1">{label}</p>
      <p className={cn(
        'font-display text-3xl font-semibold leading-tight',
        VARIANT_CLASSES[variant]
      )}>
        {value}
      </p>
      {sublabel && (
        <p className="font-sans text-xs text-stone-400 mt-1">{sublabel}</p>
      )}
    </div>
  )
}

export default StatsCard
