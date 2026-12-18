import type { Metadata } from "next"
import Image from "next/image"
import logoHorizontal from "@/assets/logo.png"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { LoginForm } from "@/features/auth/components/LoginForm"
import { APP_NAME } from "@/config/app.config"

export const dynamic = "force-dynamic"

export const metadata: Metadata = {
  title: "Masuk",
}

export default function LoginPage() {
  return (
    <Card className="shadow-lg border-border/80">
      <CardHeader className="items-center text-center space-y-3 pb-2">
        <div className="mx-auto flex items-center justify-center rounded-xl bg-muted/50 dark:bg-zinc-950 border border-border px-5 py-3 shadow-2xs">
          <Image
            src={logoHorizontal}
            alt={APP_NAME}
            height={36}
            className="object-contain h-9 w-auto dark:invert"
            priority
          />
        </div>
        <div className="space-y-1">
          <CardTitle className="text-xl font-semibold tracking-tight">
            Masuk ke {APP_NAME}
          </CardTitle>
          <CardDescription>
            Masukkan email dan password untuk melanjutkan
          </CardDescription>
        </div>
      </CardHeader>
      <CardContent className="pt-2">
        <LoginForm />
      </CardContent>
    </Card>
  )
}
