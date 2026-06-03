import { toast as sonnerToast } from 'sonner'

type ToastOpts = { title?: string; description?: string; variant?: 'destructive' | 'default' }

export function useToast() {
  function toast(opts: string | ToastOpts) {
    if (typeof opts === 'string') return sonnerToast(opts)
    const { title, description, variant } = opts
    if (variant === 'destructive') {
      return sonnerToast.error(title ?? description ?? 'Erreur')
    }
    return sonnerToast(title ?? description ?? '')
  }

  return { toast }
}

export default useToast
