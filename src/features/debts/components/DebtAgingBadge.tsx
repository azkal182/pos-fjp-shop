"use client"

import { useEffect, useState } from "react"
import { Badge } from "@/components/ui/badge"
import { classifyDebtClient, type AgingCategory } from "../utils/aging.utils"

// Cache sederhana di module level agar tidak fetch berulang
let cachedCategories: AgingCategory[] | null = null

async function fetchCategories(): Promise<AgingCategory[]> {
  if (cachedCategories) return cachedCategories
  const res = await fetch("/api/debt-aging-categories")
  const json = await res.json()
  cachedCategories = json.data ?? []
  return cachedCategories!
}

interface DebtAgingBadgeProps {
  debtDate: Date | string
  categories?: AgingCategory[]
}

export function DebtAgingBadge({ debtDate, categories: propCategories }: DebtAgingBadgeProps) {
  const [categories, setCategories] = useState<AgingCategory[]>(propCategories ?? [])

  useEffect(() => {
    if (propCategories) {
      setCategories(propCategories)
      return
    }
    fetchCategories().then(setCategories).catch(() => {})
  }, [propCategories])

  const result = classifyDebtClient(debtDate, categories)

  if (!result) {
    return (
      <Badge variant="outline" className="bg-muted text-muted-foreground border-border">
        Tidak Dikategorikan
      </Badge>
    )
  }

  return (
    <Badge
      variant="outline"
      className="gap-1"
      style={{
        backgroundColor: `${result.color}20`,
        borderColor: `${result.color}60`,
        color: result.color,
      }}
    >
      {result.category.name}
      <span className="opacity-70">({result.daysDiff}h)</span>
    </Badge>
  )
}
