interface PageHeaderProps {
  title:     string
  subtitle?: string
  action?:   React.ReactNode
}

export function PageHeader({ title, subtitle, action }: PageHeaderProps) {
  return (
    <div className="flex items-start justify-between mb-6">
      <div>
        <h1 className="font-display text-2xl font-semibold text-stone-900 leading-tight">{title}</h1>
        {subtitle && (
          <p className="font-sans text-sm text-stone-400 mt-0.5">{subtitle}</p>
        )}
      </div>
      {action}
    </div>
  )
}
