'use client'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { signUp } from '@/lib/firebase/auth'
import { getFirebaseErrorMessage } from '@/lib/utils/error'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Field, FieldLabel, FieldError } from '@/components/ui/field'

const SignupSchema = z
  .object({
    displayName: z.string().min(2, 'Nom requis'),
    email: z.string().email('Email invalide'),
    password: z.string().min(6, 'Le mot de passe doit faire au moins 6 caractères'),
    confirm: z.string().min(1),
  })
  .refine((data) => data.password === data.confirm, {
    message: "Les mots de passe ne correspondent pas",
    path: ['confirm'],
  })

type SignupInput = z.infer<typeof SignupSchema>

export function SignupPage() {
  const [serverError, setServerError] = useState('')
  const form = useForm<SignupInput>({ resolver: zodResolver(SignupSchema) })

  async function onSubmit(data: SignupInput) {
    setServerError('')
    try {
      await signUp(data.email, data.password, data.displayName)
    } catch (error) {
      setServerError(getFirebaseErrorMessage(error))
    }
  }

  return (
    <div className="min-h-screen bg-stone-50 flex items-center justify-center p-4">
      <div className="w-full max-w-sm space-y-6">
        <div className="text-center">
          <h1 className="font-display text-2xl font-semibold text-stone-900">Créer un compte</h1>
        </div>

        <div className="bg-white border border-stone-200 rounded-xl shadow-card p-6">
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">

            <Field>
              <FieldLabel htmlFor="displayName" className="font-sans text-sm font-medium text-stone-700">Nom complet</FieldLabel>
              <Input id="displayName" {...form.register('displayName')} />
              <FieldError>{form.formState.errors.displayName?.message as React.ReactNode}</FieldError>
            </Field>

            <Field>
              <FieldLabel htmlFor="email" className="font-sans text-sm font-medium text-stone-700">Email</FieldLabel>
              <Input id="email" {...form.register('email')} />
              <FieldError>{form.formState.errors.email?.message as React.ReactNode}</FieldError>
            </Field>

            <Field>
              <FieldLabel htmlFor="password" className="font-sans text-sm font-medium text-stone-700">Mot de passe</FieldLabel>
              <Input id="password" type="password" {...form.register('password')} />
              <FieldError>{form.formState.errors.password?.message as React.ReactNode}</FieldError>
            </Field>

            <Field>
              <FieldLabel htmlFor="confirm" className="font-sans text-sm font-medium text-stone-700">Confirmer le mot de passe</FieldLabel>
              <Input id="confirm" type="password" {...form.register('confirm')} />
              <FieldError>{form.formState.errors.confirm?.message as React.ReactNode}</FieldError>
            </Field>

            {serverError && (
              <p className="text-sm text-red-600 bg-red-50 px-3 py-2 rounded-lg">{serverError}</p>
            )}

            <Button type="submit" className="w-full bg-amber-400 hover:bg-amber-500 text-white font-sans font-medium">Créer le compte</Button>
          </form>
        </div>

      </div>
    </div>
  )
}
