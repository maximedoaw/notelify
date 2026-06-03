interface EmptyStateProps {
  icon:        React.ReactNode
  title:       string
  description: string
  action?:     React.ReactNode
}

export function EmptyState({ icon, title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <div className="text-stone-300 mb-4">{icon}</div>
      <h3 className="font-display text-base font-medium text-stone-700 mb-1">{title}</h3>
      <p className="font-sans text-sm text-stone-400 max-w-xs mb-4">{description}</p>
      {action}
    </div>
  )
}
