"use client"

import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { Eye, EyeOff } from "lucide-react"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group"
import { Spinner } from "@/components/ui/spinner"
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog"
import { createUserSchema, updateUserSchema, type CreateUserInput, type UpdateUserInput } from "../schemas/user.schema"

interface UserFormProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  defaultValues?: { name: string; email: string }
  onSubmit: (data: CreateUserInput | UpdateUserInput) => Promise<void>
  isLoading?: boolean
  mode?: "create" | "edit"
}

export function UserForm({ open, onOpenChange, defaultValues, onSubmit, isLoading, mode = "create" }: UserFormProps) {
  const [showPassword, setShowPassword] = useState(false)

  const schema = mode === "create" ? createUserSchema : updateUserSchema
  const { register, handleSubmit, reset, formState: { errors } } = useForm<any>({
    resolver: zodResolver(schema),
    defaultValues: defaultValues ?? { name: "", email: "", password: "" },
    values: defaultValues,
  })

  function handleClose() { reset(); onOpenChange(false) }

  async function handleFormSubmit(data: any) {
    await onSubmit(data)
    reset()
  }

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{mode === "create" ? "Tambah Pengguna" : "Edit Pengguna"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="u-name">Nama</Label>
            <Input id="u-name" {...register("name")} placeholder="Nama lengkap" aria-invalid={!!errors.name} />
            {errors.name && <p className="text-xs text-destructive">{String(errors.name.message)}</p>}
          </div>
          <div className="space-y-2">
            <Label htmlFor="u-email">Email</Label>
            <Input id="u-email" type="email" {...register("email")} placeholder="email@example.com" aria-invalid={!!errors.email} />
            {errors.email && <p className="text-xs text-destructive">{String(errors.email.message)}</p>}
          </div>
          {mode === "create" && (
            <div className="space-y-2">
              <Label htmlFor="u-password">Password</Label>
              <InputGroup>
                <InputGroupInput
                  id="u-password"
                  type={showPassword ? "text" : "password"}
                  {...register("password")}
                  placeholder="Min. 8 karakter"
                  aria-invalid={!!errors.password}
                />
                <InputGroupAddon align="inline-end">
                  <InputGroupButton
                    size="icon-xs"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? "Sembunyikan password" : "Tampilkan password"}
                  >
                    {showPassword ? <EyeOff /> : <Eye />}
                  </InputGroupButton>
                </InputGroupAddon>
              </InputGroup>
              {errors.password && <p className="text-xs text-destructive">{String(errors.password.message)}</p>}
            </div>
          )}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={handleClose} disabled={isLoading}>Batal</Button>
            <Button type="submit" disabled={isLoading}>
              {isLoading && <Spinner className="mr-2" />}
              {mode === "create" ? "Tambah" : "Simpan"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
