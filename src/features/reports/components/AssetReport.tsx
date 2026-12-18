"use client"

import { useEffect, useState } from "react"
import { FileDown } from "lucide-react"
import { formatDateCompactWIB } from "@/lib/timezone"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Switch } from "@/components/ui/switch"
import { Label } from "@/components/ui/label"
import { Spinner } from "@/components/ui/spinner"
import { CurrencyDisplay } from "@/components/shared/CurrencyDisplay"
import { DataTable, type Column } from "@/components/shared/DataTable"
import { Pagination } from "@/components/shared/Pagination"
import { StatusBadge } from "@/components/shared/StatusBadge"
import { Skeleton } from "@/components/ui/skeleton"
import { usePdfExport, fetchImageAsBase64 } from "@/lib/pdf/usePdfExport"
import { useSettingsStore } from "@/stores/settings.store"
import type { AssetReport as AssetReportType, AssetReportItem } from "../types/report.types"

const PAGE_LIMIT = 20

export function AssetReport() {
  const [data, setData] = useState<AssetReportType | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [onlyActive, setOnlyActive] = useState(true)
  const [page, setPage] = useState(1)
  const { exportPdf, isGenerating } = usePdfExport()
  const { reload } = useSettingsStore()

  useEffect(() => {
    setIsLoading(true)
    fetch(`/api/reports/assets?onlyActive=${onlyActive}`)
      .then((r) => r.json())
      .then((json) => {
        setData(json.data ?? null)
        setPage(1)
      })
      .catch(() => {})
      .finally(() => setIsLoading(false))
  }, [onlyActive])

  async function handleExportPdf() {
    if (!data) return
    await reload()
    const freshStore = useSettingsStore.getState().store
    const suffix = onlyActive ? "aktif" : "semua"
    const filename = `laporan-assets-${suffix}-${formatDateCompactWIB()}.pdf`
    const [{ AssetReportPdf }, logoBase64] = await Promise.all([
      import("../pdf/AssetReportPdf"),
      freshStore.logoUrl ? fetchImageAsBase64(freshStore.logoUrl) : Promise.resolve(null),
    ])

    await exportPdf(
      <AssetReportPdf
        data={data}
        storeName={freshStore.storeName || "FJP Shop"}
        storeAddress={freshStore.storeAddress}
        storePhone={freshStore.storePhone}
        logoUrl={logoBase64 || undefined}
      />,
      filename
    )
  }

  const total = data?.items.length ?? 0
  const totalPages = Math.max(1, Math.ceil(total / PAGE_LIMIT))
  const currentPage = Math.min(page, totalPages)
  const startIndex = (currentPage - 1) * PAGE_LIMIT
  const paginatedRows = (data?.items ?? [])
    .slice(startIndex, startIndex + PAGE_LIMIT)
    .map((item, i) => ({ ...item, no: startIndex + i + 1 }))

  const columns: Column<AssetReportItem & { no: number }>[] = [
    {
      header: "#",
      render: (row) => <span className="text-sm text-muted-foreground">{row.no}</span>,
    },
    {
      header: "Produk",
      render: (row) => (
        <div className="flex flex-col gap-0.5">
          <div className="flex items-center gap-2">
            <p className="font-medium text-sm">{row.productName}</p>
            <StatusBadge status={row.isActive ? "ACTIVE" : "INACTIVE"} className="text-[10px]" />
          </div>
          <p className="text-xs text-muted-foreground">
            {row.categoryName} · <span className="font-mono">{row.productCode}</span> · {row.unit}
          </p>
        </div>
      ),
    },
    {
      header: "Jumlah Asset",
      render: (row) => (
        <div>
          <span className="text-sm font-semibold tabular-nums">
            {row.stock.toLocaleString("id-ID")} {row.unit}
          </span>
          {row.reservedStock > 0 && (
            <p className="text-xs text-orange-600">
              Pending penjualan: {row.reservedStock.toLocaleString("id-ID")} · Tersedia: {row.availableStock.toLocaleString("id-ID")}
            </p>
          )}
        </div>
      ),
    },
    {
      header: "Harga Beli",
      render: (row) => <CurrencyDisplay amount={row.buyPrice} className="text-sm" />,
    },
    {
      header: "Harga Jual",
      render: (row) => <CurrencyDisplay amount={row.sellPrice} className="text-sm" />,
    },
    {
      header: "Nilai Asset (Harga Beli)",
      render: (row) => <CurrencyDisplay amount={row.totalAssetBuy} className="text-sm font-semibold" />,
    },
    {
      header: "Nilai Asset (Harga Jual)",
      render: (row) => <CurrencyDisplay amount={row.totalAssetSell} className="text-sm font-semibold text-green-600" />,
    },
  ]

  return (
    <div className="space-y-6">
      {/* Header + Toggle Filter + Export */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 rounded-lg border bg-card px-3 py-2">
          <Switch
            id="asset-only-active"
            checked={onlyActive}
            onCheckedChange={setOnlyActive}
          />
          <Label htmlFor="asset-only-active" className="text-sm font-medium cursor-pointer">
            {onlyActive ? "Hanya Produk Aktif" : "Semua Produk (Aktif & Nonaktif)"}
          </Label>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={handleExportPdf}
          disabled={isGenerating || isLoading || !data}
          className="gap-2 shrink-0"
        >
          {isGenerating ? <Spinner /> : <FileDown className="h-4 w-4" />}
          Export PDF
        </Button>
      </div>

      {isLoading ? (
        <div className="space-y-4">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {[1, 2, 3, 4].map((i) => (
              <Card key={i} className="py-4">
                <CardContent className="space-y-2">
                  <Skeleton className="h-3 w-28" />
                  <Skeleton className="h-6 w-32" />
                </CardContent>
              </Card>
            ))}
          </div>
          <Card>
            <CardContent className="space-y-3 py-4">
              {[1, 2, 3, 4, 5].map((i) => (
                <Skeleton key={i} className="h-8 w-full" />
              ))}
            </CardContent>
          </Card>
        </div>
      ) : data ? (
        <>
          {/* Summary Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <Card className="py-4">
              <CardContent>
                <p className="text-xs text-muted-foreground uppercase tracking-wide mb-1">Total Produk</p>
                <p className="text-xl font-bold">{data.totalProducts.toLocaleString("id-ID")}</p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Total Qty Asset: {data.totalAssetQty.toLocaleString("id-ID")}
                  {data.totalReservedQty > 0 ? ` (${data.totalReservedQty.toLocaleString("id-ID")} pending)` : ""}
                </p>
              </CardContent>
            </Card>
            <Card className="py-4">
              <CardContent>
                <p className="text-xs text-muted-foreground uppercase tracking-wide mb-1">Total Nilai Asset (Harga Beli)</p>
                <CurrencyDisplay amount={data.totalAssetBuyValue} className="text-xl font-bold" />
                <p className="text-xs text-muted-foreground mt-0.5">Modal stok saat ini</p>
              </CardContent>
            </Card>
            <Card className="py-4 border-green-200 dark:border-green-900/50">
              <CardContent>
                <p className="text-xs text-muted-foreground uppercase tracking-wide mb-1">Total Nilai Asset (Harga Jual)</p>
                <CurrencyDisplay amount={data.totalAssetSellValue} className="text-xl font-bold text-green-600" />
                <p className="text-xs text-muted-foreground mt-0.5">Estimasi nilai jual</p>
              </CardContent>
            </Card>
            <Card className="py-4 border-blue-200 dark:border-blue-900/50">
              <CardContent>
                <p className="text-xs text-muted-foreground uppercase tracking-wide mb-1">Potensi Profit</p>
                <CurrencyDisplay amount={data.potentialProfit} className="text-xl font-bold text-blue-600" />
                <p className="text-xs text-muted-foreground mt-0.5">Selisih nilai jual &amp; beli</p>
              </CardContent>
            </Card>
          </div>

          {/* Table + Pagination */}
          <div className="space-y-2">
            <DataTable
              columns={columns}
              data={paginatedRows}
              emptyMessage="Belum ada data produk"
              keyExtractor={(r) => r.productId}
            />
            <Pagination
              meta={{
                page: currentPage,
                limit: PAGE_LIMIT,
                total,
                totalPages,
              }}
              onPageChange={setPage}
            />
          </div>
        </>
      ) : null}
    </div>
  )
}
