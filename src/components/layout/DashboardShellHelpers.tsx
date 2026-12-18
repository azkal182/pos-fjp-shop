"use client"

import { useEffect } from "react"
import { usePathname } from "next/navigation"
import { useSidebar } from "@/components/ui/sidebar"
import { Breadcrumb } from "@/components/layout/Breadcrumb"

const NO_BREADCRUMB_PATHS = ["/pos"]

/** Auto-close mobile sidebar drawer on route navigation. */
export function SidebarAutoClose({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const { setOpenMobile, isMobile } = useSidebar()

  useEffect(() => {
    if (isMobile) setOpenMobile(false)
  }, [pathname, isMobile, setOpenMobile])

  return <>{children}</>
}

export function BreadcrumbBar() {
  const pathname = usePathname()
  if (NO_BREADCRUMB_PATHS.some((p) => pathname.startsWith(p))) return null
  return (
    <div className="border-b bg-background/95 px-4 py-2">
      <Breadcrumb />
    </div>
  )
}
