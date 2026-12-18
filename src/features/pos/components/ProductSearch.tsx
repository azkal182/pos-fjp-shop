"use client"

import { useEffect, useRef, useState } from "react"
import { Search, Package, Plus } from "lucide-react"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group"
import {
  Popover,
  PopoverAnchor,
  PopoverContent,
} from "@/components/ui/popover"
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandItem,
  CommandList,
} from "@/components/ui/command"
import { Spinner } from "@/components/ui/spinner"
import { CurrencyDisplay } from "@/components/shared/CurrencyDisplay"
import { StockBadge } from "@/features/products/components/StockBadge"
import { useCartStore } from "../stores/cart.store"
import { useToast } from "@/hooks/useToast"
import { cn } from "@/lib/utils"

interface Product {
  id: string
  code: string
  name: string
  unit: string
  sellPrice: number
  buyPrice: number
  stock: number
  minStock: number
}

export function ProductSearch() {
  const [search, setSearch] = useState("")
  const [results, setResults] = useState<Product[]>([])
  const [showDropdown, setShowDropdown] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [activeIndex, setActiveIndex] = useState(-1)
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null)
  const [quantity, setQuantity] = useState("1")
  const inputRef = useRef<HTMLInputElement>(null)
  const qtyRef = useRef<HTMLInputElement>(null)
  const addItem = useCartStore((s) => s.addItem)
  const toast = useToast()

  useEffect(() => {
    if (!search.trim()) { setResults([]); setIsLoading(false); setActiveIndex(-1); return }
    setIsLoading(true)
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/products?search=${encodeURIComponent(search)}&isActive=true&limit=8`)
        const json = await res.json()
        setResults(json.data ?? [])
        setActiveIndex(-1)
      } catch { setResults([]) }
      finally { setIsLoading(false) }
    }, 300)
    return () => clearTimeout(timer)
  }, [search])

  function handleSelect(product: Product) {
    const stock = Number(product.stock ?? 0)
    if (stock <= 0) {
      toast.error("Stok produk habis, tidak bisa ditambahkan")
      return
    }
    setSelectedProduct(product)
    setQuantity("1")
    setSearch("")
    setResults([])
    setShowDropdown(false)
    setActiveIndex(-1)
    setTimeout(() => qtyRef.current?.focus(), 50)
  }

  function handleAdd() {
    if (!selectedProduct) return
    const qty = Math.max(1, parseInt(quantity) || 1)
    if (qty > Number(selectedProduct.stock ?? 0)) {
      toast.error("Qty melebihi stok yang tersedia")
      return
    }
    addItem({
      productId: selectedProduct.id,
      productCode: selectedProduct.code,
      productName: selectedProduct.name,
      unit: selectedProduct.unit,
      sellPrice: Number(selectedProduct.sellPrice),
      buyPrice: Number(selectedProduct.buyPrice),
      stock: Number(selectedProduct.stock),
      quantity: qty,
      discountAmount: 0,
    })
    setSelectedProduct(null)
    setQuantity("1")
    setTimeout(() => inputRef.current?.focus(), 50)
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (!showDropdown || results.length === 0) return
    if (e.key === "ArrowDown") {
      e.preventDefault()
      setActiveIndex((prev) => Math.min(prev + 1, results.length - 1))
    } else if (e.key === "ArrowUp") {
      e.preventDefault()
      setActiveIndex((prev) => Math.max(prev - 1, 0))
    } else if (e.key === "Enter") {
      e.preventDefault()
      if (activeIndex >= 0 && results[activeIndex]) handleSelect(results[activeIndex])
    } else if (e.key === "Escape") {
      setShowDropdown(false)
      setActiveIndex(-1)
    }
  }

  function handleItemFlowKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key !== "Enter") return
    e.preventDefault()
    handleAdd()
  }

  const canAdd = !!selectedProduct
    && (parseInt(quantity) || 0) > 0
    && (parseInt(quantity) || 0) <= selectedProduct.stock

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[430px_1fr] gap-3 items-start">
      <Popover open={showDropdown && !!search.trim()} onOpenChange={setShowDropdown}>
        <PopoverAnchor asChild>
          <InputGroup className="h-10 bg-background">
            <InputGroupAddon align="inline-start">
              <Search />
            </InputGroupAddon>
            <InputGroupInput
              ref={inputRef}
              value={search}
              onChange={(e) => { setSearch(e.target.value); setShowDropdown(true) }}
              onFocus={() => search.trim() && setShowDropdown(true)}
              onKeyDown={handleKeyDown}
              placeholder="Cari produk (nama atau kode SKU)..."
              autoFocus
              role="combobox"
              aria-autocomplete="list"
              aria-expanded={showDropdown && !!search.trim()}
            />
            {search && (
              <InputGroupAddon align="inline-end" className="text-xs">
                {isLoading ? <Spinner className="size-3.5" /> : results.length > 0 ? `${results.length} hasil` : null}
              </InputGroupAddon>
            )}
          </InputGroup>
        </PopoverAnchor>

        <PopoverContent
          align="start"
          className="w-(--radix-popover-trigger-width) max-w-[calc(100vw-2rem)] p-0"
          onOpenAutoFocus={(e) => e.preventDefault()}
          onMouseDown={(e) => e.preventDefault()}
        >
          <Command shouldFilter={false}>
            <CommandList>
              {isLoading ? (
                <div className="flex items-center justify-center gap-2 py-6 text-sm text-muted-foreground">
                  <Spinner className="size-4" />
                  Mencari produk...
                </div>
              ) : (
                <>
                  <CommandEmpty>
                    Produk tidak ditemukan untuk &ldquo;<span className="font-medium">{search}</span>&rdquo;
                  </CommandEmpty>
                  <CommandGroup>
                    {results.map((p, i) => {
                      const outOfStock = Number(p.stock ?? 0) <= 0
                      return (
                        <CommandItem
                          key={p.id}
                          value={p.id}
                          disabled={outOfStock}
                          onSelect={() => handleSelect(p)}
                          onMouseEnter={() => !outOfStock && setActiveIndex(i)}
                          className={cn(
                            "flex items-center gap-3 py-2.5",
                            i === activeIndex && "bg-muted text-foreground"
                          )}
                        >
                          <div className="flex h-8 w-8 items-center justify-center rounded-md bg-muted shrink-0">
                            <Package className="h-4 w-4 text-muted-foreground" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="font-medium truncate">{p.name}</p>
                            <p className="text-xs text-muted-foreground font-mono">{p.code}</p>
                          </div>
                          <div className="text-right shrink-0 space-y-1">
                            <CurrencyDisplay amount={Number(p.sellPrice)} className="text-sm font-semibold block" />
                            <StockBadge stock={p.stock} minStock={p.minStock} />
                          </div>
                        </CommandItem>
                      )
                    })}
                  </CommandGroup>
                </>
              )}
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>

      {selectedProduct && (
        <div className="rounded-lg border bg-muted/20 p-3 space-y-3">
          <div className="flex items-end justify-between gap-3">
            <div className="text-xs min-w-0 flex-1">
              <p className="font-semibold truncate">{selectedProduct.name}</p>
              <p className="text-muted-foreground font-mono truncate">{selectedProduct.code} · {selectedProduct.unit}</p>
            </div>
            <div className="space-y-1 w-24 shrink-0">
              <Label className="text-xs text-muted-foreground">Qty</Label>
              <Input
                ref={qtyRef}
                type="number"
                min={1}
                max={selectedProduct.stock}
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                onFocus={(e) => e.target.select()}
                onKeyDown={handleItemFlowKeyDown}
                className="h-9 text-sm text-center"
              />
            </div>
            <Button type="button" className="h-9 gap-1.5 shrink-0" disabled={!canAdd} onClick={handleAdd}>
              <Plus className="h-4 w-4" />
              Tambahkan Item
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
