"use client"

import { useState, useEffect } from "react"
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Cell } from "recharts"
import { CurrencyDisplay } from "@/components/shared/CurrencyDisplay"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Skeleton } from "@/components/ui/skeleton"
import { Spinner } from "@/components/ui/spinner"
import { Button } from "@/components/ui/button"
import { FileDown } from "lucide-react"
import { usePdfExport, fetchImageAsBase64 } from "@/lib/pdf/usePdfExport"
import { formatDateWIB } from "@/lib/timezone"
import { useSettingsStore } from "@/stores/settings.store"
import type { DebtReport as DebtReportType } from "../types/report.types"

const debtChartConfig = {
  totalOutstanding: {
    label: "Outstanding",
    color: "var(--chart-1)",
  },
} satisfies ChartConfig

interface DebtRow {
  id: string
  customerId: string
  originalAmount: number
  paidAmount: number
  remainingAmount: number
  status: string
  debtDate: string
  customer: { id: string; name: string; phone: string | null }
  transaction: { code: string; id?: string }
}

export function DebtReport() {
  const [data, setData] = useState<DebtReportType | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const { exportPdf, isGenerating } = usePdfExport()
  const { reload } = useSettingsStore()

  useEffect(() => {
    fetch("/api/reports/debts")
      .then((r) => r.json())
      .then((json) => setData(json.data))
      .catch(() => {})
      .finally(() => setIsLoading(false))
  }, [])

  async function handleExportPdf() {
    if (!data) return
    await reload()
    const freshStore = useSettingsStore.getState().store

    let debts: DebtRow[] = []
    const [{ DebtReportPdf }, logoBase64] = await Promise.all([
      import("../pdf/DebtReportPdf"),
      freshStore.logoUrl ? fetchImageAsBase64(freshStore.logoUrl) : Promise.resolve(null),
      fetch("/api/debts?limit=500&page=1")
        .then((r) => r.json())
        .then((json) => {
          debts = Array.isArray(json.data) ? json.data : []
        })
        .catch(() => {}),
    ])

    await exportPdf(
      <DebtReportPdf
        debts={debts}
        storeName={freshStore.storeName || "FJP Shop"}
        storeAddress={freshStore.storeAddress}
        storePhone={freshStore.storePhone}
        logoUrl={logoBase64 || undefined}
        totalOutstanding={data.totalOutstanding}
        customersWithDebt={data.totalCustomersWithDebt}
      />,
      `laporan-piutang-${formatDateWIB()}.pdf`
    )
  }

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-2 gap-4">
          {[1, 2].map((i) => (
            <Card key={i} className="py-4">
              <CardContent className="space-y-2">
                <Skeleton className="h-3 w-28" />
                <Skeleton className="h-6 w-36" />
              </CardContent>
            </Card>
          ))}
        </div>
        <Card className="p-4">
          <Skeleton className="h-[200px] w-full" />
        </Card>
      </div>
    )
  }

  if (!data) return null

  return (
    <div className="space-y-6">
      {/* Header + Export */}
      <div className="flex items-center justify-between">
        <div />
        <Button
          variant="outline"
          size="sm"
          onClick={handleExportPdf}
          disabled={isGenerating}
          className="gap-2 shrink-0"
        >
          {isGenerating ? <Spinner /> : <FileDown className="h-4 w-4" />}
          Export PDF
        </Button>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-2 gap-4">
        <Card className="py-4">
          <CardContent>
            <p className="text-xs text-muted-foreground uppercase tracking-wide mb-1">Total Outstanding</p>
            <CurrencyDisplay amount={data.totalOutstanding} className="text-xl font-bold text-red-600" />
          </CardContent>
        </Card>
        <Card className="py-4">
          <CardContent>
            <p className="text-xs text-muted-foreground uppercase tracking-wide mb-1">Customer Berpiutang</p>
            <p className="text-xl font-bold">{data.totalCustomersWithDebt}</p>
          </CardContent>
        </Card>
      </div>

      {/* Chart */}
      {data.buckets.length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold">Breakdown per Aging</CardTitle>
          </CardHeader>
          <CardContent>
            <ChartContainer config={debtChartConfig} className="h-[200px] w-full aspect-auto">
              <BarChart data={data.buckets} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                <XAxis type="number" tickFormatter={(v) => `${(v / 1000).toFixed(0)}rb`} tickLine={false} axisLine={false} />
                <YAxis type="category" dataKey="categoryName" tickLine={false} axisLine={false} width={80} />
                <ChartTooltip content={<ChartTooltipContent />} />
                <Bar dataKey="totalOutstanding" radius={[0, 3, 3, 0]}>
                  {data.buckets.map((entry, i) => (
                    <Cell key={i} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ChartContainer>
          </CardContent>
        </Card>
      )}

      {/* Table */}
      <div className="rounded-lg border overflow-hidden">
        <Table>
          <TableHeader className="bg-muted/50">
            <TableRow>
              <TableHead className="text-xs uppercase tracking-wide">Kategori</TableHead>
              <TableHead className="w-[80px] text-center text-xs uppercase tracking-wide">Jumlah</TableHead>
              <TableHead className="w-[140px] text-right text-xs uppercase tracking-wide">Outstanding</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.buckets.map((bucket) => (
              <TableRow key={bucket.categoryName}>
                <TableCell>
                  <div className="flex items-center gap-2">
                    <span className="h-3 w-3 rounded-full shrink-0" style={{ backgroundColor: bucket.color }} />
                    <span className="text-sm font-medium">{bucket.categoryName}</span>
                  </div>
                </TableCell>
                <TableCell className="text-center text-sm">{bucket.count}</TableCell>
                <TableCell className="text-right">
                  <CurrencyDisplay amount={bucket.totalOutstanding} className="text-sm font-semibold" />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  )
}
