"use client"

import { AreaChart, Area, XAxis, YAxis, CartesianGrid } from "recharts"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart"
import { Skeleton } from "@/components/ui/skeleton"
import { formatWIB } from "@/lib/timezone"

interface SalesChartProps {
  data: { date: string; revenue: number; cashCollected?: number }[]
  isLoading?: boolean
}

const chartConfig = {
  revenue: {
    label: "Nilai Penjualan",
    color: "var(--chart-2)",
  },
  cashCollected: {
    label: "Kas Masuk",
    color: "#16a34a",
  },
} satisfies ChartConfig

function formatRevenue(value: number): string {
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}jt`
  if (value >= 1_000) return `${(value / 1_000).toFixed(0)}rb`
  return String(value)
}

export function SalesChart({ data, isLoading }: SalesChartProps) {
  if (isLoading) {
    return (
      <Card>
        <CardHeader><CardTitle className="text-base">Penjualan 30 Hari Terakhir</CardTitle></CardHeader>
        <CardContent><Skeleton className="h-48 w-full" /></CardContent>
      </Card>
    )
  }

  const hasCashData = data.some((d) => (d.cashCollected ?? 0) > 0)

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base">Penjualan 30 Hari Terakhir</CardTitle>
        {hasCashData && (
          <CardDescription className="text-xs">
            Nilai Penjualan (accrual) vs Kas Masuk (cash basis)
          </CardDescription>
        )}
      </CardHeader>
      <CardContent>
        <ChartContainer config={chartConfig} className="h-[200px] w-full aspect-auto">
          <AreaChart data={data} margin={{ top: 4, right: 4, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id="revenueGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="var(--color-revenue)" stopOpacity={0.3} />
                <stop offset="95%" stopColor="var(--color-revenue)" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="cashGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="var(--color-cashCollected)" stopOpacity={0.2} />
                <stop offset="95%" stopColor="var(--color-cashCollected)" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" vertical={false} />
            <XAxis
              dataKey="date"
              tickFormatter={(v) => formatWIB(String(v), "dd/MM")}
              tickLine={false}
              axisLine={false}
              interval="preserveStartEnd"
            />
            <YAxis
              tickFormatter={formatRevenue}
              tickLine={false}
              axisLine={false}
              width={40}
            />
            <ChartTooltip
              content={
                <ChartTooltipContent
                  labelFormatter={(label) => formatWIB(String(label), "dd MMM yyyy")}
                />
              }
            />
            {hasCashData && <ChartLegend content={<ChartLegendContent />} />}
            <Area
              type="monotone"
              dataKey="revenue"
              stroke="var(--color-revenue)"
              strokeWidth={2}
              fill="url(#revenueGradient)"
            />
            {hasCashData && (
              <Area
                type="monotone"
                dataKey="cashCollected"
                stroke="var(--color-cashCollected)"
                strokeWidth={2}
                fill="url(#cashGradient)"
                strokeDasharray="4 2"
              />
            )}
          </AreaChart>
        </ChartContainer>
      </CardContent>
    </Card>
  )
}
