"use client"

import dynamic from "next/dynamic"
import { PageWrapper } from "@/components/layout/PageWrapper"
import { Skeleton } from "@/components/ui/skeleton"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { SalesReport } from "@/features/reports/components/SalesReport"

function ReportTabFallback() {
  return <Skeleton className="h-[360px] w-full rounded-xl" />
}

const ProductReport = dynamic(
  () => import("@/features/reports/components/ProductReport").then((m) => m.ProductReport),
  { loading: ReportTabFallback }
)
const DebtReport = dynamic(
  () => import("@/features/reports/components/DebtReport").then((m) => m.DebtReport),
  { loading: ReportTabFallback }
)
const ProfitReport = dynamic(
  () => import("@/features/reports/components/ProfitReport").then((m) => m.ProfitReport),
  { loading: ReportTabFallback }
)
const AssetReport = dynamic(
  () => import("@/features/reports/components/AssetReport").then((m) => m.AssetReport),
  { loading: ReportTabFallback }
)

export default function ReportsPage() {
  return (
    <PageWrapper title="Laporan">
      <Tabs defaultValue="sales">
        <div className="overflow-x-auto pb-1">
          <TabsList className="w-max sm:w-auto">
            <TabsTrigger value="sales">Penjualan</TabsTrigger>
            <TabsTrigger value="products">Produk</TabsTrigger>
            <TabsTrigger value="debts">Hutang</TabsTrigger>
            <TabsTrigger value="profit">Profit</TabsTrigger>
            <TabsTrigger value="assets">Assets</TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="sales" className="mt-6">
          <SalesReport />
        </TabsContent>
        <TabsContent value="products" className="mt-6">
          <ProductReport />
        </TabsContent>
        <TabsContent value="debts" className="mt-6">
          <DebtReport />
        </TabsContent>
        <TabsContent value="profit" className="mt-6">
          <ProfitReport />
        </TabsContent>
        <TabsContent value="assets" className="mt-6">
          <AssetReport />
        </TabsContent>
      </Tabs>
    </PageWrapper>
  )
}
