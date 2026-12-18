import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"

interface StockBadgeProps {
  stock: number
  reservedStock?: number  // stok yang di-reserve oleh DRAFT orders
  minStock: number
  className?: string
}

export function StockBadge({ stock, reservedStock = 0, minStock, className }: StockBadgeProps) {
  // availableStock = stok yang benar-benar bisa dijual
  const available = stock - reservedStock

  if (available <= 0) {
    return (
      <Badge
        variant="outline"
        className={cn(
          "bg-red-100 text-red-800 border-red-200 dark:bg-red-900/30 dark:text-red-400 dark:border-red-800",
          className
        )}
      >
        {stock > 0 ? `Reserved (${stock})` : "Habis"}
      </Badge>
    )
  }

  if (available <= minStock) {
    return (
      <Badge
        variant="outline"
        className={cn(
          "bg-yellow-100 text-yellow-800 border-yellow-200 dark:bg-yellow-900/30 dark:text-yellow-400 dark:border-yellow-800",
          className
        )}
      >
        Rendah ({available})
      </Badge>
    )
  }

  return (
    <Badge
      variant="outline"
      className={cn(
        "bg-green-100 text-green-800 border-green-200 dark:bg-green-900/30 dark:text-green-400 dark:border-green-800",
        className
      )}
    >
      {available}
    </Badge>
  )
}
