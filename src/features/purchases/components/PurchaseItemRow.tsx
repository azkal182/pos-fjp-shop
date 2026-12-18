"use client"

import { useEffect, useState } from "react"
import { Trash2, Package, Tag, AlertCircle } from "lucide-react"
import { useFormContext } from "react-hook-form"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
  InputGroupText,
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
import { cn } from "@/lib/utils"
import type { CreatePurchaseInput } from "../schemas/purchase.schema"

interface Product {
  id: string
  name: string
  code: string
  unit: string
  buyPrice: number
}

interface PurchaseItemRowProps {
  index: number
  onRemove: () => void
  vendorId?: string
}

export function PurchaseItemRow({ index, onRemove, vendorId }: PurchaseItemRowProps) {
  const { register, setValue, watch, formState: { errors } } = useFormContext<CreatePurchaseInput>()

  const [products, setProducts] = useState<Product[]>([])
  const [search, setSearch] = useState("")
  const [showDropdown, setShowDropdown] = useState(false)
  const [isSearching, setIsSearching] = useState(false)
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null)
  const [catalogPrice, setCatalogPrice] = useState<number | null>(null)
  const [activeIndex, setActiveIndex] = useState(-1)

  // Baca nilai langsung dari watch (bukan useWatch) agar tidak trigger re-render parent
  const qty = watch(`items.${index}.quantity`) ?? 1
  const buyPrice = watch(`items.${index}.buyPrice`) ?? 0
  const subtotal = (Number(qty) || 0) * (Number(buyPrice) || 0)

  const itemErrors = (errors.items as any)?.[index]

  async function fetchCatalogPrice(productId: string): Promise<number | null> {
    if (!vendorId) return null
    try {
      const res = await fetch(`/api/products/${productId}/vendor-prices/${vendorId}`)
      if (!res.ok) return null
      const json = await res.json()
      return json.data ? Number(json.data.buyPrice) : null
    } catch { return null }
  }

  useEffect(() => {
    if (!search.trim()) { setProducts([]); setIsSearching(false); setActiveIndex(-1); return }
    setIsSearching(true)
    const timer = setTimeout(async () => {
      try {
        const params = new URLSearchParams({ search, isActive: "true", limit: "8" })
        if (vendorId) params.set("vendorId", vendorId)
        const res = await fetch(`/api/products?${params}`)
        const json = await res.json()
        setProducts(json.data ?? [])
        setActiveIndex(-1)
      } catch { setProducts([]) }
      finally { setIsSearching(false) }
    }, 300)
    return () => clearTimeout(timer)
  }, [search, vendorId])

  async function selectProduct(product: Product) {
    // Set search text dulu sebelum async call agar input langsung terisi
    setSearch(product.name)
    setShowDropdown(false)
    setActiveIndex(-1)
    setSelectedProduct(product)

    // Set productId
    setValue(`items.${index}.productId`, product.id, { shouldDirty: true, shouldValidate: false })

    // Set harga default dulu (dari produk), lalu update jika ada catalog
    setValue(`items.${index}.buyPrice`, product.buyPrice, { shouldDirty: true, shouldValidate: false })
    setCatalogPrice(null)

    // Fetch catalog price async — update jika ada
    const catalog = await fetchCatalogPrice(product.id)
    if (catalog !== null) {
      setCatalogPrice(catalog)
      setValue(`items.${index}.buyPrice`, catalog, { shouldDirty: true, shouldValidate: false })
    }
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (!showDropdown || products.length === 0) return
    if (e.key === "ArrowDown") {
      e.preventDefault()
      setActiveIndex((prev) => Math.min(prev + 1, products.length - 1))
    } else if (e.key === "ArrowUp") {
      e.preventDefault()
      setActiveIndex((prev) => Math.max(prev - 1, 0))
    } else if (e.key === "Enter") {
      e.preventDefault()
      if (activeIndex >= 0 && products[activeIndex]) selectProduct(products[activeIndex])
    } else if (e.key === "Escape") {
      setShowDropdown(false)
      setActiveIndex(-1)
    }
  }

  const isPriceFromCatalog = catalogPrice !== null && Number(buyPrice) === catalogPrice
  const isPriceManual = catalogPrice !== null && Number(buyPrice) !== catalogPrice

  return (
    <div className="grid grid-cols-1 sm:grid-cols-[1fr_72px_130px_90px_36px] gap-2 items-start">
      {/* Produk search */}
      <div>
        <Popover open={showDropdown && !!search.trim()} onOpenChange={setShowDropdown}>
          <PopoverAnchor asChild>
            <InputGroup>
              <InputGroupInput
                value={search}
                onChange={(e) => { setSearch(e.target.value); setShowDropdown(true) }}
                onFocus={() => search.trim() && setShowDropdown(true)}
                onKeyDown={handleKeyDown}
                placeholder="Cari produk..."
                aria-invalid={!!itemErrors?.productId}
                aria-autocomplete="list"
                aria-expanded={showDropdown && !!search.trim()}
                role="combobox"
                autoComplete="off"
              />
              {isSearching && (
                <InputGroupAddon align="inline-end">
                  <Spinner className="size-3.5" />
                </InputGroupAddon>
              )}
            </InputGroup>
          </PopoverAnchor>

          <PopoverContent
            align="start"
            className="w-(--radix-popover-trigger-width) p-0"
            onOpenAutoFocus={(e) => e.preventDefault()}
            onMouseDown={(e) => e.preventDefault()}
          >
            <Command shouldFilter={false}>
              <CommandList>
                <CommandEmpty>Produk tidak ditemukan.</CommandEmpty>
                <CommandGroup>
                  {products.map((p, i) => (
                    <CommandItem
                      key={p.id}
                      value={p.id}
                      onSelect={() => selectProduct(p)}
                      onMouseEnter={() => setActiveIndex(i)}
                      className={cn(
                        "flex items-center gap-2 py-2",
                        i === activeIndex && "bg-muted text-foreground"
                      )}
                    >
                      <Package className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                      <div className="flex-1 min-w-0">
                        <span className="font-medium truncate block">{p.name}</span>
                        <span className="text-xs text-muted-foreground font-mono">{p.code} · {p.unit}</span>
                      </div>
                      <CurrencyDisplay amount={p.buyPrice} className="text-xs shrink-0 text-muted-foreground" />
                    </CommandItem>
                  ))}
                </CommandGroup>
              </CommandList>
            </Command>
          </PopoverContent>
        </Popover>

        {/* Hidden input untuk productId — dikelola via setValue */}
        <input type="hidden" {...register(`items.${index}.productId`)} />

        {itemErrors?.productId && (
          <p className="text-xs text-destructive mt-1">{itemErrors.productId.message}</p>
        )}
        {selectedProduct && (
          <div className="flex items-center gap-1.5 mt-1">
            {isPriceFromCatalog && (
              <span className="inline-flex items-center gap-1 text-xs text-green-600 dark:text-green-400">
                <Tag className="h-3 w-3" />
                Harga catalog
              </span>
            )}
            {isPriceManual && (
              <span className="inline-flex items-center gap-1 text-xs text-amber-600 dark:text-amber-400">
                <AlertCircle className="h-3 w-3" />
                Harga manual (catalog: <CurrencyDisplay amount={catalogPrice!} className="text-xs" />)
              </span>
            )}
            {catalogPrice === null && (
              <span className="text-xs text-muted-foreground">
                HPP: <CurrencyDisplay amount={selectedProduct.buyPrice} className="text-xs" />
                {" · "}{selectedProduct.unit}
              </span>
            )}
          </div>
        )}
      </div>

      {/* Qty — pakai register biasa, tidak ada konflik */}
      <div>
        <Input
          type="number"
          min={1}
          placeholder="1"
          className="text-sm text-center"
          aria-invalid={!!itemErrors?.quantity}
          {...register(`items.${index}.quantity`, {
            valueAsNumber: true,
            min: { value: 1, message: "Min 1" },
          })}
        />
        {itemErrors?.quantity && (
          <p className="text-xs text-destructive mt-1">{itemErrors.quantity.message}</p>
        )}
      </div>

      {/* Harga Beli — pakai register saja, TANPA value prop agar tidak konflik */}
      <div>
        <InputGroup className={cn(isPriceFromCatalog && "border-green-400 dark:border-green-600")}>
          <InputGroupAddon align="inline-start">
            <InputGroupText className="text-xs">Rp</InputGroupText>
          </InputGroupAddon>
          <InputGroupInput
            type="number"
            min={0}
            placeholder="0"
            aria-invalid={!!itemErrors?.buyPrice}
            {...register(`items.${index}.buyPrice`, { valueAsNumber: true })}
          />
        </InputGroup>
        {itemErrors?.buyPrice && (
          <p className="text-xs text-destructive mt-1">{itemErrors.buyPrice.message}</p>
        )}
      </div>

      {/* Subtotal */}
      <div className="flex items-center justify-end h-9">
        <CurrencyDisplay amount={subtotal} className="text-sm font-semibold" />
      </div>

      {/* Hapus */}
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="h-9 w-9 text-muted-foreground hover:text-destructive"
        onClick={onRemove}
        aria-label="Hapus item"
      >
        <Trash2 className="h-4 w-4" />
      </Button>
    </div>
  )
}
