"use client"

import { useEffect, useState } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { AlertCircle, ArrowDown, ArrowUp, ChevronsUpDown } from "lucide-react"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command"
import { Spinner } from "@/components/ui/spinner"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog"
import { cn } from "@/lib/utils"
import { stockAdjustmentSchema, type StockAdjustmentInput } from "../schemas"

interface Product {
  id: string
  name: string
  code: string
  unit: string
  stock: number
}

interface StockAdjustmentFormProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSuccess: () => void
}

export function StockAdjustmentForm({ open, onOpenChange, onSuccess }: StockAdjustmentFormProps) {
  const [products, setProducts] = useState<Product[]>([])
  const [search, setSearch] = useState("")
  const [isSearching, setIsSearching] = useState(false)
  const [showDropdown, setShowDropdown] = useState(false)
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [apiError, setApiError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors },
  } = useForm<StockAdjustmentInput>({
    resolver: zodResolver(stockAdjustmentSchema),
    defaultValues: { productId: "", type: "ADJUSTMENT_IN", quantity: 1, notes: "" },
  })

  const selectedType = watch("type")
  const qtyValue = watch("quantity")

  // Search produk dengan debounce saat popover terbuka
  useEffect(() => {
    if (!showDropdown) return
    setIsSearching(true)
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/products?search=${encodeURIComponent(search)}&isActive=true&limit=10`)
        const json = await res.json()
        setProducts(json.data ?? [])
      } catch { setProducts([]) }
      finally { setIsSearching(false) }
    }, 250)
    return () => clearTimeout(timer)
  }, [search, showDropdown])

  function selectProduct(product: Product) {
    setSelectedProduct(product)
    setValue("productId", product.id, { shouldValidate: true })
    setSearch("")
    setShowDropdown(false)
  }

  function handleClose() {
    reset()
    setSearch("")
    setSelectedProduct(null)
    setApiError(null)
    onOpenChange(false)
  }

  async function onSubmit(data: StockAdjustmentInput) {
    setIsSubmitting(true)
    setApiError(null)
    try {
      const res = await fetch("/api/stock-movements/adjust", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error ?? "Gagal menyimpan penyesuaian")
      onSuccess()
      handleClose()
    } catch (err) {
      setApiError(err instanceof Error ? err.message : "Terjadi kesalahan")
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Penyesuaian Stok</DialogTitle>
          <DialogDescription>
            Koreksi stok secara manual. Setiap penyesuaian akan tercatat di log pergerakan stok.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          {/* Tipe penyesuaian */}
          <div className="space-y-2">
            <Label>Tipe Penyesuaian</Label>
            <ToggleGroup
              type="single"
              variant="outline"
              value={selectedType}
              onValueChange={(v) => {
                if (v) setValue("type", v as "ADJUSTMENT_IN" | "ADJUSTMENT_OUT")
              }}
              className="grid w-full grid-cols-2"
            >
              <ToggleGroupItem
                value="ADJUSTMENT_IN"
                className={cn(
                  "w-full gap-2",
                  selectedType === "ADJUSTMENT_IN" &&
                    "border-green-500 bg-green-50 text-green-700 hover:bg-green-100 dark:bg-green-950/30 dark:text-green-400"
                )}
              >
                <ArrowUp className="h-4 w-4" />
                Penambahan
              </ToggleGroupItem>
              <ToggleGroupItem
                value="ADJUSTMENT_OUT"
                className={cn(
                  "w-full gap-2",
                  selectedType === "ADJUSTMENT_OUT" &&
                    "border-red-500 bg-red-50 text-red-700 hover:bg-red-100 dark:bg-red-950/30 dark:text-red-400"
                )}
              >
                <ArrowDown className="h-4 w-4" />
                Pengurangan
              </ToggleGroupItem>
            </ToggleGroup>
            <input type="hidden" {...register("type")} />
          </div>

          {/* Pilih produk */}
          <div className="space-y-2">
            <Label>Produk</Label>
            <Popover open={showDropdown} onOpenChange={setShowDropdown}>
              <PopoverTrigger asChild>
                <Button
                  type="button"
                  variant="outline"
                  role="combobox"
                  aria-expanded={showDropdown}
                  aria-invalid={!!errors.productId}
                  className={cn(
                    "w-full justify-between font-normal",
                    !selectedProduct && "text-muted-foreground"
                  )}
                >
                  <span className="truncate">
                    {selectedProduct
                      ? `${selectedProduct.name} (${selectedProduct.code})`
                      : "Cari nama atau kode produk..."}
                  </span>
                  <ChevronsUpDown className="h-4 w-4 opacity-50 shrink-0" />
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-(--radix-popover-trigger-width) p-0" align="start">
                <Command shouldFilter={false}>
                  <CommandInput
                    value={search}
                    onValueChange={setSearch}
                    placeholder="Ketik nama atau kode produk..."
                  />
                  <CommandList>
                    {isSearching ? (
                      <div className="flex items-center justify-center gap-2 py-6 text-xs text-muted-foreground">
                        <Spinner className="size-3.5" />
                        Mencari produk...
                      </div>
                    ) : (
                      <>
                        <CommandEmpty>Produk tidak ditemukan.</CommandEmpty>
                        <CommandGroup>
                          {products.map((p) => (
                            <CommandItem
                              key={p.id}
                              value={p.id}
                              onSelect={() => selectProduct(p)}
                              className="flex items-center justify-between gap-2 py-2"
                            >
                              <div className="min-w-0">
                                <span className="font-medium truncate block">{p.name}</span>
                                <span className="text-xs text-muted-foreground font-mono">{p.code}</span>
                              </div>
                              <span className="text-xs text-muted-foreground shrink-0">
                                Stok: {p.stock} {p.unit}
                              </span>
                            </CommandItem>
                          ))}
                        </CommandGroup>
                      </>
                    )}
                  </CommandList>
                </Command>
              </PopoverContent>
            </Popover>
            <input type="hidden" {...register("productId")} />
            {errors.productId && (
              <p className="text-xs text-destructive">{errors.productId.message}</p>
            )}
            {selectedProduct && (
              <p className="text-xs text-muted-foreground">
                Stok saat ini:{" "}
                <span className="font-medium text-foreground">
                  {selectedProduct.stock} {selectedProduct.unit}
                </span>
              </p>
            )}
          </div>

          {/* Qty */}
          <div className="space-y-2">
            <Label htmlFor="adj-qty">
              Jumlah {selectedType === "ADJUSTMENT_IN" ? "Penambahan" : "Pengurangan"}
            </Label>
            <Input
              id="adj-qty"
              type="number"
              min={1}
              placeholder="0"
              {...register("quantity", { valueAsNumber: true })}
              aria-invalid={!!errors.quantity}
            />
            {errors.quantity && (
              <p className="text-xs text-destructive">{errors.quantity.message}</p>
            )}
            {/* Preview stok setelah adjustment */}
            {selectedProduct && qtyValue > 0 && (
              <p className="text-xs text-muted-foreground">
                Stok setelah:{" "}
                <span className={`font-medium ${
                  selectedType === "ADJUSTMENT_IN" ? "text-green-600" : "text-red-600"
                }`}>
                  {selectedType === "ADJUSTMENT_IN"
                    ? selectedProduct.stock + (qtyValue || 0)
                    : selectedProduct.stock - (qtyValue || 0)}{" "}
                  {selectedProduct.unit}
                </span>
              </p>
            )}
          </div>

          {/* Alasan */}
          <div className="space-y-2">
            <Label htmlFor="adj-notes">Alasan Penyesuaian</Label>
            <Textarea
              id="adj-notes"
              placeholder="Contoh: Koreksi stok opname, barang rusak, dll..."
              rows={2}
              {...register("notes")}
              aria-invalid={!!errors.notes}
            />
            {errors.notes && (
              <p className="text-xs text-destructive">{errors.notes.message}</p>
            )}
          </div>

          {apiError && (
            <Alert variant="destructive">
              <AlertCircle />
              <AlertDescription>{apiError}</AlertDescription>
            </Alert>
          )}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={handleClose} disabled={isSubmitting}>
              Batal
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting}
              variant={selectedType === "ADJUSTMENT_OUT" ? "destructive" : "default"}
            >
              {isSubmitting && <Spinner className="mr-2" />}
              Simpan Penyesuaian
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
