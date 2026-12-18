"use client"

import "./globals.css"
import { AlertTriangle } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  return (
    <html lang="id">
      <body className="min-h-screen flex items-center justify-center bg-background text-foreground p-4">
        <Empty className="max-w-md border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <AlertTriangle className="text-destructive" />
            </EmptyMedia>
            <EmptyTitle>Terjadi kesalahan</EmptyTitle>
            <EmptyDescription>
              {error.message || "Terjadi kesalahan yang tidak terduga pada aplikasi."}
            </EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button onClick={() => reset()}>Coba lagi</Button>
          </EmptyContent>
        </Empty>
      </body>
    </html>
  )
}
