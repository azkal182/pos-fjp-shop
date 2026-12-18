import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar"
import { AppSidebar } from "@/components/layout/Sidebar"
import { Header } from "@/components/layout/Header"
import { BreadcrumbBar, SidebarAutoClose } from "@/components/layout/DashboardShellHelpers"

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset className="min-w-0 overflow-hidden">
        <SidebarAutoClose>
          <Header />
          <BreadcrumbBar />
          <main className="flex flex-1 flex-col gap-4 p-0 overflow-y-auto overflow-x-hidden min-w-0">
            {children}
          </main>
        </SidebarAutoClose>
      </SidebarInset>
    </SidebarProvider>
  )
}
