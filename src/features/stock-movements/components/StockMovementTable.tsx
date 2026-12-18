"use client"

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { DataTable, type Column } from "@/components/shared/DataTable"
import { SearchInput } from "@/components/shared/SearchInput"
import { DateRangePicker } from "@/components/shared/DateRangePicker"
import { Pagination } from "@/components/shared/Pagination"
import { StatusBadge } from "@/components/shared/StatusBadge"
import { formatWIB } from "@/lib/timezone"
import type { PaginationMeta } from "@/types"

interface StockMovement {
  id: string
  type: string
  quantity: number
  stockBefore: number
  stockAfter: number
  referenceCode: string | null
  createdAt: string
  product: { id: string; name: string; code: string; unit: string }
}

interface StockMovementTableProps {
  data: StockMovement[]
  meta: PaginationMeta
  isLoading?: boolean
  filters: {
    search: string
    type: string
    dateFrom?: Date
    dateTo?: Date
  }
  onFilterChange: (key: string, value: string) => void
  onDateRangeChange: (range: { from?: Date; to?: Date }) => void
  onPageChange: (page: number) => void
}

export function StockMovementTable({
  data,
  meta,
  isLoading,
  filters,
  onFilterChange,
  onDateRangeChange,
  onPageChange,
}: StockMovementTableProps) {
  const columns: Column<StockMovement>[] = [
    {
      header: "Produk",
      render: (row) => (
        <div>
          <p className="font-medium text-sm">{row.product.name}</p>
          <p className="text-xs text-muted-foreground font-mono">{row.product.code}</p>
        </div>
      ),
    },
    {
      header: "Tipe",
      render: (row) => <StatusBadge status={row.type} />,
    },
    {
      header: "Qty",
      render: (row) => (
        <span className={`font-semibold text-sm ${row.quantity > 0 ? "text-green-600" : "text-red-600"}`}>
          {row.quantity > 0 ? `+${row.quantity}` : row.quantity} {row.product.unit}
        </span>
      ),
    },
    {
      header: "Stok",
      render: (row) => (
        <span className="text-sm text-muted-foreground">
          {row.stockBefore} → <span className="font-medium text-foreground">{row.stockAfter}</span>
        </span>
      ),
    },
    {
      header: "Referensi",
      render: (row) => (
        <span className="font-mono text-xs">{row.referenceCode ?? "—"}</span>
      ),
    },
    {
      header: "Tanggal",
      render: (row) => (
        <span className="text-xs text-muted-foreground">
          {formatWIB(row.createdAt, "dd MMM yyyy HH:mm")}
        </span>
      ),
    },
  ]

  return (
    <div className="space-y-4">
      {/* Filter bar */}
      <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-2 sm:gap-3">
        <SearchInput
          value={filters.search}
          onChange={(v) => onFilterChange("search", v)}
          placeholder="Cari nama produk..."
          className="w-full sm:w-56"
        />
        <Select
          value={filters.type || "all"}
          onValueChange={(v) => onFilterChange("type", v === "all" ? "" : v)}
        >
          <SelectTrigger className="w-full sm:w-48">
            <SelectValue placeholder="Semua Tipe" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Semua Tipe</SelectItem>
            <SelectItem value="PURCHASE_IN">Barang Masuk</SelectItem>
            <SelectItem value="SALE_OUT">Penjualan</SelectItem>
            <SelectItem value="ADJUSTMENT_IN">Penyesuaian Masuk</SelectItem>
            <SelectItem value="ADJUSTMENT_OUT">Penyesuaian Keluar</SelectItem>
          </SelectContent>
        </Select>
        <DateRangePicker
          value={{ from: filters.dateFrom, to: filters.dateTo }}
          onChange={onDateRangeChange}
          placeholder="Filter tanggal..."
          className="w-full sm:w-64"
        />
      </div>

      <DataTable
        columns={columns}
        data={data}
        isLoading={isLoading}
        emptyMessage="Belum ada pergerakan stok"
        emptyDescription="Pergerakan stok akan tercatat otomatis saat ada pembelian atau penjualan"
        keyExtractor={(row) => row.id}
      />

      <Pagination meta={meta} onPageChange={onPageChange} />
    </div>
  )
}
