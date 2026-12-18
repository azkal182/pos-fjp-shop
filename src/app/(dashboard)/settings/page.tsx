import type { Metadata } from "next"
import { PageWrapper } from "@/components/layout/PageWrapper"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { StoreSettings } from "@/features/settings/components/StoreSettings"
import { PosSettings } from "@/features/settings/components/PosSettings"
import { AgingSettings } from "@/features/settings/components/AgingSettings"
import { PrinterSettings } from "@/features/settings/components/PrinterSettings"

export const metadata: Metadata = { title: "Pengaturan" }

export default function SettingsPage() {
  return (
    <PageWrapper title="Pengaturan">
      <Tabs defaultValue="store" className="space-y-6">
        <div className="overflow-x-auto pb-1">
          <TabsList className="w-max sm:w-auto">
            <TabsTrigger value="store">Toko</TabsTrigger>
            <TabsTrigger value="pos">POS</TabsTrigger>
            <TabsTrigger value="printer">Printer</TabsTrigger>
            <TabsTrigger value="aging">Aging Hutang</TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="store">
          <Card className="max-w-2xl">
            <CardHeader>
              <CardTitle>Informasi Toko</CardTitle>
              <CardDescription>Nama toko dan informasi kontak yang tampil di struk</CardDescription>
            </CardHeader>
            <CardContent>
              <StoreSettings />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="pos">
          <Card className="max-w-2xl">
            <CardHeader>
              <CardTitle>Pengaturan Kasir</CardTitle>
              <CardDescription>Konfigurasi tampilan dan perilaku modul kasir</CardDescription>
            </CardHeader>
            <CardContent>
              <PosSettings />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="printer">
          <Card>
            <CardHeader>
              <CardTitle>Pengaturan Printer Thermal</CardTitle>
              <CardDescription>Konfigurasi printer nota dan logo struk</CardDescription>
            </CardHeader>
            <CardContent>
              <PrinterSettings />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="aging">
          <Card>
            <CardHeader>
              <CardTitle>Kategori Aging Hutang</CardTitle>
              <CardDescription>Konfigurasi klasifikasi hutang berdasarkan umur</CardDescription>
            </CardHeader>
            <CardContent>
              <AgingSettings />
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </PageWrapper>
  )
}
