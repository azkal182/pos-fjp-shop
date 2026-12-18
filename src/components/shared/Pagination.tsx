"use client"

import {
  Pagination as ShadcnPagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination"
import type { PaginationMeta } from "@/types"

interface PaginationProps {
  meta: PaginationMeta
  onPageChange: (page: number) => void
}

export function Pagination({ meta, onPageChange }: PaginationProps) {
  const { page, limit, total, totalPages } = meta
  const from = total === 0 ? 0 : (page - 1) * limit + 1
  const to = Math.min(page * limit, total)

  if (totalPages <= 1) return null

  const pages = getPageNumbers(page, totalPages)
  const isFirst = page <= 1
  const isLast = page >= totalPages

  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between px-2 py-3">
      <p className="text-sm text-muted-foreground text-center sm:text-left">
        Menampilkan <span className="font-medium text-foreground">{from}–{to}</span> dari{" "}
        <span className="font-medium text-foreground">{total}</span> data
      </p>

      <ShadcnPagination className="mx-0 w-auto justify-center sm:justify-end">
        <PaginationContent>
          <PaginationItem>
            <PaginationPrevious
              href="#"
              text="Sebelumnya"
              aria-disabled={isFirst}
              tabIndex={isFirst ? -1 : undefined}
              className={isFirst ? "pointer-events-none opacity-50" : undefined}
              onClick={(e) => {
                e.preventDefault()
                if (!isFirst) onPageChange(page - 1)
              }}
            />
          </PaginationItem>

          {pages.map((p, i) =>
            p === "..." ? (
              <PaginationItem key={`ellipsis-${i}`}>
                <PaginationEllipsis />
              </PaginationItem>
            ) : (
              <PaginationItem key={p}>
                <PaginationLink
                  href="#"
                  isActive={p === page}
                  onClick={(e) => {
                    e.preventDefault()
                    if (p !== page) onPageChange(p)
                  }}
                >
                  {p}
                </PaginationLink>
              </PaginationItem>
            )
          )}

          <PaginationItem>
            <PaginationNext
              href="#"
              text="Berikutnya"
              aria-disabled={isLast}
              tabIndex={isLast ? -1 : undefined}
              className={isLast ? "pointer-events-none opacity-50" : undefined}
              onClick={(e) => {
                e.preventDefault()
                if (!isLast) onPageChange(page + 1)
              }}
            />
          </PaginationItem>
        </PaginationContent>
      </ShadcnPagination>
    </div>
  )
}

function getPageNumbers(current: number, total: number): (number | "...")[] {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1)

  const pages: (number | "...")[] = [1]

  if (current > 3) pages.push("...")
  for (let i = Math.max(2, current - 1); i <= Math.min(total - 1, current + 1); i++) {
    pages.push(i)
  }
  if (current < total - 2) pages.push("...")

  pages.push(total)
  return pages
}
