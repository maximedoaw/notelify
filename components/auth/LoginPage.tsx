'use client'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { signIn, signInWithGoogle } from '@/lib/firebase/auth'
import { getFirebaseErrorMessage } from '@/lib/utils/error'
import { Button } from '@/components/ui/button'
import { Input }  from '@/components/ui/input'
import { Field, FieldLabel, FieldError } from '@/components/ui/field'

const LoginSchema = z.object({
  email:    z.string().email('Email invalide'),
  password: z.string().min(1, 'Mot de passe requis'),
})
type LoginInput = z.infer<typeof LoginSchema>

export function LoginPage() {
  const [serverError, setServerError] = useState('')
  const form = useForm<LoginInput>({ resolver: zodResolver(LoginSchema) })

  async function onSubmit(data: LoginInput) {
    setServerError('')
    try {
      await signIn(data.email, data.password)
    } catch (error) {
      setServerError(getFirebaseErrorMessage(error))
    }
  }

  return (
    <div className="min-h-screen bg-stone-50 flex items-center justify-center p-4">
      <div className="w-full max-w-sm space-y-6">

        {/* Brand */}
        <div className="text-center">
          <div className="inline-flex items-center justify-center w-10 h-10
                          rounded-xl bg-amber-400 mb-4">
            <span className="text-white font-display font-bold text-lg">E</span>
          </div>
          <h1 className="font-display text-2xl font-semibold text-stone-900">
            EvalTrack
          </h1>
          <p className="text-sm text-stone-400 mt-1 font-sans">
            Gestion des évaluations académiques
          </p>
        </div>

        {/* Card */}
        <div className="bg-white border border-stone-200 rounded-xl shadow-card p-6">
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">

              <Field>
                <FieldLabel htmlFor="email" className="font-sans text-sm font-medium text-stone-700">
                  Email
                </FieldLabel>
                <Input
                  id="email"
                  {...form.register('email')}
                  type="email"
                  placeholder="vous@etablissement.cm"
                  aria-invalid={!!form.formState.errors.email}
                  className="border-stone-200 focus-visible:ring-amber-400/30 focus-visible:border-amber-400"
                />
                <FieldError>{form.formState.errors.email?.message as React.ReactNode}</FieldError>
              </Field>

              <Field>
                <FieldLabel htmlFor="password" className="font-sans text-sm font-medium text-stone-700">
                  Mot de passe
                </FieldLabel>
                <Input
                  id="password"
                  {...form.register('password')}
                  type="password"
                  aria-invalid={!!form.formState.errors.password}
                  className="border-stone-200 focus-visible:ring-amber-400/30 focus-visible:border-amber-400"
                />
                <FieldError>{form.formState.errors.password?.message as React.ReactNode}</FieldError>
              </Field>

              {serverError && (
                <p className="text-sm text-red-600 bg-red-50 px-3 py-2 rounded-lg">
                  {serverError}
                </p>
              )}

              <div className="flex flex-col gap-2">
                <Button
                  type="submit"
                  disabled={form.formState.isSubmitting}
                  className="w-full bg-amber-400 hover:bg-amber-500 text-white font-sans font-medium"
                >
                  {form.formState.isSubmitting ? 'Connexion…' : 'Se connecter'}
                </Button>

                <Button
                  type="button"
                  onClick={async () => {
                    setServerError('')
                    try {
                      await signInWithGoogle()
                    } catch (e) {
                      setServerError(getFirebaseErrorMessage(e))
                    }
                  }}
                  className="w-full bg-white border border-stone-200 text-stone-700 hover:bg-stone-50"
                >
                  Se connecter avec Google
                </Button>
              </div>

            </form>
        </div>

        <p className="text-center text-xs text-stone-400 font-sans">
          Accès réservé au personnel et étudiants de l'établissement
        </p>
      </div>
    </div>
  )
}