export function LoadingScreen() {
  return (
    <div className="min-h-screen bg-stone-50 flex items-center justify-center">
      <div className="flex flex-col items-center gap-3">
        <div className="w-8 h-8 rounded-lg bg-amber-400 animate-pulse" />
        <p className="font-sans text-sm text-stone-400">Chargement…</p>
      </div>
    </div>
  )
}
