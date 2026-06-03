import { PageHeader } from '@/components/shared/PageHeader'

export default function OverviewPage() {
  return (
    <div>
      <PageHeader
        title="Vue d'ensemble"
        subtitle="Bienvenue sur EvalTrack"
      />
      <p className="font-sans text-sm text-stone-500">Sélectionne une section dans la sidebar pour commencer.</p>
    </div>
  )
}
