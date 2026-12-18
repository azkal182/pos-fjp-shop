"use client"

import { useState, useCallback } from "react"
import { BarChart, Bar, XAxis, YAxis, CartesianGrid } from "recharts"
import { ReportFilters } from "./ReportFilters"
import { CurrencyDisplay } from "@/components/shared/CurrencyDisplay"
import { DataTable, type Column } from "@/components/shared/DataTable"
import { Card, CardContent, CardDescription, CardHeader } from "@/components/ui/card"
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart"
import { Skeleton } from "@/components/ui/skeleton"
import { Spinner } from "@/components/ui/spinner"
import { Button } from "@/components/ui/button"
import { FileDown } from "lucide-react"
import { formatWIB, formatDateCompactWIB, toCalendarDateParam } from "@/lib/timezone"
import { usePdfExport, fetchImageAsBase64 } from "@/lib/pdf/usePdfExport"
import { useSettingsStore } from "@/stores/settings.store"
import type { SalesReport as SalesReportType, SalesDataPoint } from "../types/report.types"

const salesChartConfig = {
  totalRevenue: {
    label: "Nilai Penjualan",
    color: "var(--chart-2)",
  },
  cashCollected: {
    label: "Kas Masuk",
    color: "#16a34a",
  },
} satisfies ChartConfig

function formatRevenue(v: number) {
  if (v >= 1_000_000) return `${(v / 1_000_000).toFixed(1)}jt`
  if (v >= 1_000) return `${(v / 1_000).toFixed(0)}rb`
  return String(v)
}

export function SalesReport() {
  const [data, setData] = useState<SalesReportType | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [currentFilters, setCurrentFilters] = useState<any>(null)
  const { exportPdf, isGenerating } = usePdfExport()
  const { reload } = useSettingsStore()

  const fetchData = useCallback(async (filters: any) => {
    setIsLoading(true)
    setCurrentFilters(filters)
    try {
      const params = new URLSearchParams()
      if (filters.dateFrom) params.set("dateFrom", toCalendarDateParam(filters.dateFrom))
      if (filters.dateTo) params.set("dateTo", toCalendarDateParam(filters.dateTo))
      if (filters.groupBy) params.set("groupBy", filters.groupBy)
      const res = await fetch(`/api/reports/sales?${params}`)
      const json = await res.json()
      setData(json.data)
    } catch {} finally { setIsLoading(false) }
  }, [])

  async function handleExportPdf() {
    if (!data) return
    await reload()
    const freshStore = useSettingsStore.getState().store
    const dateFrom = currentFilters?.dateFrom ?? new Date(Date.now() - 29 * 86400000)
    const dateTo = currentFilters?.dateTo ?? new Date()
    const fromSlug = currentFilters?.dateFrom
      ? toCalendarDateParam(currentFilters.dateFrom).replace(/-/g, "")
      : formatDateCompactWIB(dateFrom)
    const toSlug = currentFilters?.dateTo
      ? toCalendarDateParam(currentFilters.dateTo).replace(/-/g, "")
      : formatDateCompactWIB(dateTo)
    const filename = `laporan-penjualan-${fromSlug}-${toSlug}.pdf`
    const [{ SalesReportPdf }, logoBase64] = await Promise.all([
      import("../pdf/SalesReportPdf"),
      freshStore.logoUrl ? fetchImageAsBase64(freshStore.logoUrl) : Promise.resolve(null),
    ])
    await exportPdf(
      <SalesReportPdf
        data={data}
        storeName={freshStore.storeName || "FJP Shop"}
        storeAddress={freshStore.storeAddress}
        storePhone={freshStore.storePhone}
        logoUrl={logoBase64 || undefined}
        dateFrom={dateFrom}
        dateTo={dateTo}
      />,
      filename
    )
  }

  const columns: Column<SalesDataPoint>[] = [
    {
      header: "Tanggal",
      render: (row) => (
        <span className="text-sm">{formatWIB(row.date, "dd MMM yyyy")}</span>
      ),
    },
    { header: "Transaksi", render: (row) => <span className="text-sm">{row.transactionCount}</span> },
    {
      header: "Nilai Penjualan",
      render: (row) => <CurrencyDisplay amount={row.totalRevenue} className="font-semibold" />,
    },
    {
      header: "Kas Masuk",
      render: (row) => <CurrencyDisplay amount={row.cashCollected} className="font-semibold text-green-600" />,
    },
    {
      header: "Piutang Baru",
      render: (row) => row.newDebt > 0
        ? <CurrencyDisplay amount={row.newDebt} className="text-sm text-orange-600" />
        : <span className="text-xs text-muted-foreground">—</span>,
    },
  ]

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-start gap-3">
        <div className="flex-1 min-w-0">
          <ReportFilters onFilter={fetchData} showGroupBy />
        </div>
        {data && (
          <Button variant="outline" size="sm" onClick={handleExportPdf} disabled={isGenerating} className="gap-2 shrink-0 self-start">
            {isGenerating ? <Spinner /> : <FileDown className="h-4 w-4" />}
            Export PDF
          </Button>
        )}
      </div>

      {/* Summary — dual: accrual + cash */}
      {data && (
        <div className="space-y-3">
          {/* Accrual */}
          <div>
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">
              Nilai Penjualan (Accrual)
            </p>
            <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">
              {[
                { label: "Total Nilai Penjualan", value: data.totalRevenue },
                { label: "Total Transaksi", value: data.totalTransactions, isCount: true },
                { label: "Rata-rata / Transaksi", value: data.totalTransactions > 0 ? data.totalRevenue / data.totalTransactions : 0 },
              ].map((item) => (
                <Card key={item.label} className="py-4">
                  <CardContent>
                    <p className="text-xs text-muted-foreground uppercase tracking-wide mb-1">{item.label}</p>
                    {item.isCount
                      ? <p className="text-xl font-bold">{item.value}</p>
                      : <CurrencyDisplay amount={item.value} className="text-xl font-bold" />
                    }
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>

          {/* Cash Basis */}
          <div>
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">
              Kas Masuk (Cash Basis)
            </p>
            <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">
              <Card className="py-4 border-green-200 dark:border-green-900/50">
                <CardContent>
                  <p className="text-xs text-muted-foreground uppercase tracking-wide mb-1">Total Kas Masuk</p>
                  <CurrencyDisplay amount={data.totalCashCollected} className="text-xl font-bold text-green-600" />
                  <p className="text-xs text-muted-foreground mt-0.5">Tunai + bayar hutang</p>
                </CardContent>
              </Card>
              <Card className="py-4 border-orange-200 dark:border-orange-900/50">
                <CardContent>
                  <p className="text-xs text-muted-foreground uppercase tracking-wide mb-1">Piutang Baru</p>
                  <CurrencyDisplay amount={data.totalNewDebt} className="text-xl font-bold text-orange-600" />
                  <p className="text-xs text-muted-foreground mt-0.5">Belum dibayar</p>
                </CardContent>
              </Card>
              <Card className="py-4">
                <CardContent>
                  <p className="text-xs text-muted-foreground uppercase tracking-wide mb-1">Bayar Hutang Lama</p>
                  <CurrencyDisplay amount={data.totalDebtPaymentsReceived} className="text-xl font-bold" />
                  <p className="text-xs text-muted-foreground mt-0.5">Dari cicilan customer</p>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      )}

      {/* Chart — dual bar */}
      {isLoading ? (
        <div className="space-y-4">
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">
            {[1, 2, 3].map((i) => (
              <Card key={i} className="py-4">
                <CardContent className="space-y-2">
                  <Skeleton className="h-3 w-24" />
                  <Skeleton className="h-6 w-32" />
                </CardContent>
              </Card>
            ))}
          </div>
          <Card className="p-4">
            <Skeleton className="h-[220px] w-full" />
          </Card>
        </div>
      ) : data && data.data.length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="text-xs">Nilai Penjualan vs Kas Masuk per periode</CardDescription>
          </CardHeader>
          <CardContent>
            <ChartContainer config={salesChartConfig} className="h-[220px] w-full aspect-auto">
              <BarChart data={data.data} barGap={2}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis
                  dataKey="date"
                  tickFormatter={(v) => formatWIB(String(v), "dd/MM")}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis tickFormatter={formatRevenue} tickLine={false} axisLine={false} width={40} />
                <ChartTooltip
                  content={
                    <ChartTooltipContent
                      labelFormatter={(label) => formatWIB(String(label), "dd MMM yyyy")}
                    />
                  }
                />
                <ChartLegend content={<ChartLegendContent />} />
                <Bar dataKey="totalRevenue" fill="var(--color-totalRevenue)" radius={[3, 3, 0, 0]} />
                <Bar dataKey="cashCollected" fill="var(--color-cashCollected)" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ChartContainer>
          </CardContent>
        </Card>
      )}

      {/* Table */}
      {!isLoading && data && (
        <DataTable columns={columns} data={data.data} emptyMessage="Tidak ada data" keyExtractor={(r) => r.date} />
      )}
    </div>
  )
}
