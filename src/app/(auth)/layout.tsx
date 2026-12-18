import { APP_NAME } from "@/config/app.config"

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative min-h-screen flex flex-col items-center justify-center bg-muted/30 p-4 sm:p-6 overflow-hidden">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,var(--color-muted)_0%,transparent_65%)]"
      />
      <div className="relative z-10 w-full max-w-md space-y-6">
        {children}
        <p className="text-center text-xs text-muted-foreground">
          {APP_NAME} · Sistem Point of Sale
        </p>
      </div>
    </div>
  )
}
