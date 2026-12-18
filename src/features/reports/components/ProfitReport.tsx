"use client"

import { useState, useCallback } from "react"
import { AreaChart, Area, XAxis, YAxis, CartesianGrid } from "recharts"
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
import type { ProfitReport as ProfitReportType, ProfitDataPoint } from "../types/report.types"

const profitChartConfig = {
  revenue: { label: "Revenue", color: "#3b82f6" },
  cashRevenue: { label: "Kas Masuk", color: "#16a34a" },
  hpp: { label: "HPP", color: "#f59e0b" },
  profit: { label: "Profit", color: "#22c55e" },
} satisfies ChartConfig

function formatRevenue(v: number) {
  if (v >= 1_000_000) return `${(v / 1_000_000).toFixed(1)}jt`
  if (v >= 1_000) return `${(v / 1_000).toFixed(0)}rb`
  return String(v)
}

export function ProfitReport() {
  const [data, setData] = useState<ProfitReportType | null>(null)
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
      const res = await fetch(`/api/reports/profit?${params}`)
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
    const filename = `laporan-profit-${fromSlug}-${toSlug}.pdf`
    const [{ ProfitReportPdf }, logoBase64] = await Promise.all([
      import("../pdf/ProfitReportPdf"),
      freshStore.logoUrl ? fetchImageAsBase64(freshStore.logoUrl) : Promise.resolve(null),
    ])
    await exportPdf(
      <ProfitReportPdf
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

  const columns: Column<ProfitDataPoint>[] = [
    {
      header: "Tanggal",
      render: (row) => (
        <span className="text-sm">{formatWIB(row.date, "dd MMM yyyy")}</span>
      ),
    },
    { header: "Revenue", render: (row) => <CurrencyDisplay amount={row.revenue} className="text-sm" /> },
    { header: "Kas Masuk", render: (row) => <CurrencyDisplay amount={row.cashRevenue} className="text-sm text-green-600" /> },
    { header: "HPP", render: (row) => <CurrencyDisplay amount={row.hpp} className="text-sm text-muted-foreground" /> },
    {
      header: "Profit (Accrual)",
      render: (row) => <CurrencyDisplay amount={row.profit} className={`text-sm font-semibold ${row.profit >= 0 ? "text-green-600" : "text-red-600"}`} />,
    },
    {
      header: "Profit (Cash)",
      render: (row) => <CurrencyDisplay amount={row.cashProfit} className={`text-sm font-semibold ${row.cashProfit >= 0 ? "text-blue-600" : "text-red-600"}`} />,
    },
  ]

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-start gap-3">
        <div className="flex-1 min-w-0">
          <ReportFilters onFilter={fetchData} />
        </div>
        {data && (
          <Button variant="outline" size="sm" onClick={handleExportPdf} disabled={isGenerating} className="gap-2 shrink-0 self-start">
            {isGenerating ? <Spinner /> : <FileDown className="h-4 w-4" />}
            Export PDF
          </Button>
        )}
      </div>

      {data && (
        <div className="space-y-3">
          {/* Accrual */}
          <div>
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">
              Profit Accrual (berdasarkan nilai penjualan)
            </p>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              {[
                { label: "Total Revenue", value: data.totalRevenue, className: "" },
                { label: "Total HPP", value: data.totalHPP, className: "text-muted-foreground" },
                { label: "Gross Profit", value: data.totalProfit, className: data.totalProfit >= 0 ? "text-green-600" : "text-red-600" },
                { label: "Margin", value: null, extra: `${data.profitMargin.toFixed(1)}%`, className: data.profitMargin >= 0 ? "text-green-600" : "text-red-600" },
              ].map((item) => (
                <Card key={item.label} className="py-4">
                  <CardContent>
                    <p className="text-xs text-muted-foreground uppercase tracking-wide mb-1">{item.label}</p>
                    {item.value !== null
                      ? <CurrencyDisplay amount={item.value} className={`text-xl font-bold ${item.className}`} />
                      : <p className={`text-xl font-bold ${item.className}`}>{item.extra}</p>
                    }
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>

          {/* Cash Basis */}
          <div>
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">
              Profit Cash Basis (berdasarkan kas yang diterima)
            </p>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <Card className="py-4 border-green-200 dark:border-green-900/50">
                <CardContent>
                  <p className="text-xs text-muted-foreground uppercase tracking-wide mb-1">Total Kas Masuk</p>
                  <CurrencyDisplay amount={data.totalCashRevenue} className="text-xl font-bold text-green-600" />
                </CardContent>
              </Card>
              <Card className="py-4">
                <CardContent>
                  <p className="text-xs text-muted-foreground uppercase tracking-wide mb-1">HPP (proporsional)</p>
                  <CurrencyDisplay amount={data.totalHPP * (data.totalRevenue > 0 ? data.totalCashRevenue / data.totalRevenue : 0)} className="text-xl font-bold text-muted-foreground" />
                </CardContent>
              </Card>
              <Card className="py-4 border-blue-200 dark:border-blue-900/50">
                <CardContent>
                  <p className="text-xs text-muted-foreground uppercase tracking-wide mb-1">Cash Profit</p>
                  <CurrencyDisplay amount={data.totalCashProfit} className={`text-xl font-bold ${data.totalCashProfit >= 0 ? "text-blue-600" : "text-red-600"}`} />
                </CardContent>
              </Card>
              <Card className="py-4">
                <CardContent>
                  <p className="text-xs text-muted-foreground uppercase tracking-wide mb-1">Cash Margin</p>
                  <p className={`text-xl font-bold ${data.cashProfitMargin >= 0 ? "text-blue-600" : "text-red-600"}`}>
                    {data.cashProfitMargin.toFixed(1)}%
                  </p>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      )}

      {isLoading ? (
        <div className="space-y-4">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {[1, 2, 3, 4].map((i) => (
              <Card key={i} className="py-4">
                <CardContent className="space-y-2">
                  <Skeleton className="h-3 w-24" />
                  <Skeleton className="h-6 w-28" />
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
            <CardDescription className="text-xs">Revenue vs HPP vs Profit per hari</CardDescription>
          </CardHeader>
          <CardContent>
            <ChartContainer config={profitChartConfig} className="h-[220px] w-full aspect-auto">
              <AreaChart data={data.data}>
                <defs>
                  <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="var(--color-revenue)" stopOpacity={0.2} />
                    <stop offset="95%" stopColor="var(--color-revenue)" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="profitGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="var(--color-profit)" stopOpacity={0.2} />
                    <stop offset="95%" stopColor="var(--color-profit)" stopOpacity={0} />
                  </linearGradient>
                </defs>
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
                <Area type="monotone" dataKey="revenue" stroke="var(--color-revenue)" strokeWidth={2} fill="url(#revGrad)" />
                <Area type="monotone" dataKey="cashRevenue" stroke="var(--color-cashRevenue)" strokeWidth={1.5} fill="none" strokeDasharray="4 2" />
                <Area type="monotone" dataKey="hpp" stroke="var(--color-hpp)" strokeWidth={1.5} fill="none" strokeDasharray="4 2" />
                <Area type="monotone" dataKey="profit" stroke="var(--color-profit)" strokeWidth={2} fill="url(#profitGrad)" />
              </AreaChart>
            </ChartContainer>
          </CardContent>
        </Card>
      )}

      {!isLoading && data && (
        <DataTable columns={columns} data={data.data} emptyMessage="Tidak ada data" keyExtractor={(r) => r.date} />
      )}
    </div>
  )
}
