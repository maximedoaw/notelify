"use client"

import * as React from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { CreateUserSchema, type CreateUserInput } from '@/lib/schemas/user.schema'
import { Dialog, DialogTrigger, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Field, FieldLabel, FieldError } from '@/components/ui/field'
import { Select, SelectTrigger, SelectContent, SelectItem, SelectValue } from '@/components/ui/select'

type ClassItem = { id: string; name: string }

export function CreateUserDialog({ onCreated, classes = [] }: { onCreated?: () => void; classes?: ClassItem[] }) {
  const form = useForm<CreateUserInput>({ resolver: zodResolver(CreateUserSchema), defaultValues: { role: 'teacher' } as any })
  const [open, setOpen] = React.useState(false)
  // toast handled by global Toaster; keep UI minimal here

  async function onSubmit(data: CreateUserInput) {
    try {
      const res = await fetch('/api/admin/create-user', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(data),
      })

      if (!res.ok) throw new Error('Erreur')
      setOpen(false)
      onCreated?.()
    } catch (err) {
      console.error(err)
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="bg-amber-400 hover:bg-amber-500 text-white">Créer un utilisateur</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Créer un compte</DialogTitle>
        </DialogHeader>

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <Field>
            <FieldLabel>Nom complet</FieldLabel>
            <Input {...form.register('displayName')} />
            <FieldError>{form.formState.errors.displayName?.message as any}</FieldError>
          </Field>

          <Field>
            <FieldLabel>Email</FieldLabel>
            <Input {...form.register('email')} type="email" />
            <FieldError>{form.formState.errors.email?.message as any}</FieldError>
          </Field>

          <Field>
            <FieldLabel>Mot de passe provisoire</FieldLabel>
            <Input {...form.register('password')} type="password" />
            <FieldError>{form.formState.errors.password?.message as any}</FieldError>
          </Field>

          <Field>
            <FieldLabel>Rôle</FieldLabel>
            <Select onValueChange={(v) => form.setValue('role', v as any)} defaultValue={form.getValues('role')}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="dsi">DSI</SelectItem>
                <SelectItem value="daac">DAAC</SelectItem>
                <SelectItem value="teacher">Enseignant</SelectItem>
                <SelectItem value="student">Étudiant</SelectItem>
              </SelectContent>
            </Select>
            <FieldError>{form.formState.errors.role?.message as any}</FieldError>
          </Field>

          {form.watch('role') === 'student' && (
            <Field>
              <FieldLabel>Classe</FieldLabel>
              <Select onValueChange={(v) => form.setValue('classId', v)} defaultValue={form.getValues('classId') || ''}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {classes.map(c => (
                    <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FieldError>{form.formState.errors.classId?.message as any}</FieldError>
            </Field>
          )}

          <DialogFooter>
            <Button type="submit" className="bg-amber-400 hover:bg-amber-500 text-white">Créer</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export default CreateUserDialog
