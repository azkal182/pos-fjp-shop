import { prisma } from "@/lib/prisma"
import {
  startOfDayWIB,
  endOfDayWIB,
  startOfWeekWIB,
  startOfMonthWIB,
  endOfMonthWIB,
  subMonthsWIB,
  subDaysWIB,
  formatDateWIB,
} from "@/lib/timezone"
import { getDebtReport } from "@/features/reports/services/report.service"
import type { DashboardData } from "../types/dashboard.types"

export async function getDashboardData(): Promise<DashboardData> {
  const now = new Date()
  const todayStart = startOfDayWIB(now)
  const todayEnd = endOfDayWIB(now)
  const weekStart = startOfWeekWIB(now, 1)
  const monthStart = startOfMonthWIB(now)
  const monthEnd = endOfMonthWIB(now)
  const prevMonthAnchor = subMonthsWIB(now, 1)
  const prevMonthStart = startOfMonthWIB(prevMonthAnchor)
  const prevMonthEnd = endOfMonthWIB(prevMonthAnchor)
  const thirtyDaysAgo = startOfDayWIB(subDaysWIB(now, 29))

  const [
    todayAgg,
    weekAgg,
    monthAgg,
    prevMonthAgg,
    debtAgg,
    vendorDebtAgg,
    allVendors,
    lowStockProducts,
    chartData,
    topProductsRaw,
    debtReport,
    todayDebtPayments,
  ] = await Promise.all([
    // Hari ini — Accrual (semua transaksi CONFIRMED)
    prisma.transaction.aggregate({
      where: { confirmationStatus: "CONFIRMED", transactionDate: { gte: todayStart, lte: todayEnd } },
      _sum: { totalAmount: true, paidAmount: true, debtAmount: true },
      _count: true,
    }),
    // Minggu ini — Accrual
    prisma.transaction.aggregate({
      where: { confirmationStatus: "CONFIRMED", transactionDate: { gte: weekStart, lte: todayEnd } },
      _sum: { totalAmount: true },
    }),
    // Bulan ini — Accrual
    prisma.transaction.aggregate({
      where: { confirmationStatus: "CONFIRMED", transactionDate: { gte: monthStart, lte: monthEnd } },
      _sum: { totalAmount: true },
    }),
    // Bulan lalu — Accrual
    prisma.transaction.aggregate({
      where: { confirmationStatus: "CONFIRMED", transactionDate: { gte: prevMonthStart, lte: prevMonthEnd } },
      _sum: { totalAmount: true },
    }),
    // Total piutang outstanding (customer)
    prisma.debt.aggregate({
      where: { status: { in: ["UNPAID", "PARTIAL"] } },
      _sum: { remainingAmount: true },
    }),
    // Hutang ke vendor outstanding
    prisma.vendorDebt.groupBy({
      by: ["vendorId"],
      where: { status: { in: ["UNPAID", "PARTIAL"] } },
      _sum: { remainingAmount: true },
    }),
    // Top 4 vendor dengan hutang terbesar + semua vendor aktif untuk padding
    prisma.vendor.findMany({
      where: { isActive: true },
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
    // Produk stok rendah (difilter langsung di PostgreSQL)
    prisma.$queryRaw<{ id: string; name: string; stock: number; minStock: number }[]>`
      SELECT id, name, stock, "minStock"
      FROM products
      WHERE "isActive" = true AND stock <= "minStock"
      ORDER BY name ASC
    `,
    // Grafik 30 hari — Accrual
    prisma.transaction.findMany({
      where: { confirmationStatus: "CONFIRMED", transactionDate: { gte: thirtyDaysAgo, lte: todayEnd } },
      select: { totalAmount: true, paidAmount: true, transactionDate: true },
      orderBy: { transactionDate: "asc" },
    }),
    // Top 5 produk bulan ini — Accrual (semua transaksi CONFIRMED)
    prisma.transactionItem.groupBy({
      by: ["productId"],
      where: {
        transaction: {
          confirmationStatus: "CONFIRMED",
          transactionDate: { gte: monthStart, lte: monthEnd },
        },
      },
      _sum: { quantity: true, subtotal: true },
      orderBy: { _sum: { quantity: "desc" } },
      take: 5,
    }),
    // Debt report untuk aging breakdown
    getDebtReport(),
    // Pembayaran hutang langsung hari ini (Cash Basis)
    prisma.customerPayment.aggregate({
      where: {
        paymentDate: { gte: todayStart, lte: todayEnd },
        source: "DIRECT",
      },
      _sum: { amount: true },
    }),
  ])

  // Hitung % perubahan bulan ini vs bulan lalu
  const monthRevenue = Number(monthAgg._sum.totalAmount ?? 0)
  const prevMonthRevenue = Number(prevMonthAgg._sum.totalAmount ?? 0)
  const monthRevenueChange =
    prevMonthRevenue > 0
      ? ((monthRevenue - prevMonthRevenue) / prevMonthRevenue) * 100
      : monthRevenue > 0 ? 100 : 0

  // Kas masuk hari ini = paidAmount dari transaksi + pembayaran hutang langsung
  const todayCashFromTrx = Number(todayAgg._sum.paidAmount ?? 0)
  const todayCashCollected = todayCashFromTrx + Number(todayDebtPayments._sum.amount ?? 0)
  const todayNewDebt = Number(todayAgg._sum.debtAmount ?? 0)

  // Grafik: group by hari — dual line (accrual + cash)
  const chartMap = new Map<string, { revenue: number; cashCollected: number }>()
  for (const trx of chartData) {
    const key = formatDateWIB(trx.transactionDate)
    const existing = chartMap.get(key) ?? { revenue: 0, cashCollected: 0 }
    chartMap.set(key, {
      revenue: existing.revenue + Number(trx.totalAmount),
      cashCollected: existing.cashCollected + Number(trx.paidAmount),
    })
  }
  const salesChart = Array.from(chartMap.entries()).map(([date, v]) => ({ date, ...v }))

  // Top products: fetch nama produk hanya jika ada data
  const productIds = topProductsRaw.map((p) => p.productId)
  const products = productIds.length
    ? await prisma.product.findMany({
        where: { id: { in: productIds } },
        select: { id: true, name: true },
      })
    : []
  const productMap = new Map(products.map((p) => [p.id, p.name]))

  const topProducts = topProductsRaw.map((p) => ({
    productId: p.productId,
    name: productMap.get(p.productId) ?? "Unknown",
    totalQty: p._sum.quantity ?? 0,
    totalRevenue: Number(p._sum.subtotal ?? 0),
  }))

  // Build vendor debt map
  const vendorDebtMap = new Map(
    vendorDebtAgg.map((v) => [v.vendorId, Number(v._sum.remainingAmount ?? 0)])
  )
  const vendorNameMap = new Map(allVendors.map((v) => [v.id, v.name]))

  // Top 4: vendor berpiutang diurutkan terbesar, sisanya diisi vendor tanpa hutang
  const vendorsWithDebt = vendorDebtAgg
    .map((v) => ({
      vendorId: v.vendorId,
      vendorName: vendorNameMap.get(v.vendorId) ?? "Unknown",
      totalOutstanding: Number(v._sum.remainingAmount ?? 0),
    }))
    .sort((a, b) => b.totalOutstanding - a.totalOutstanding)

  const vendorsWithoutDebt = allVendors
    .filter((v) => !vendorDebtMap.has(v.id))
    .map((v) => ({ vendorId: v.id, vendorName: v.name, totalOutstanding: 0 }))

  const topVendors = [...vendorsWithDebt, ...vendorsWithoutDebt].slice(0, 4)

  return {
    salesSummary: {
      todayRevenue: Number(todayAgg._sum.totalAmount ?? 0),
      todayTransactions: todayAgg._count,
      weekRevenue: Number(weekAgg._sum.totalAmount ?? 0),
      monthRevenue,
      monthRevenueChange,
      todayCashCollected,
      todayNewDebt,
    },
    totalOutstandingDebt: Number(debtAgg._sum.remainingAmount ?? 0),
    vendorDebtSummary: {
      totalOutstanding: vendorsWithDebt.reduce((s, v) => s + v.totalOutstanding, 0),
      vendorCount: vendorsWithDebt.length,
      topVendors,
    },
    lowStockProducts,
    salesChart,
    topProducts,
    debtByAging: debtReport.buckets.map((b) => ({
      categoryName: b.categoryName,
      color: b.color,
      total: b.totalOutstanding,
    })),
  }
}
