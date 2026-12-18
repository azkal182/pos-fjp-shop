"use client"

import { useEffect, useState, useRef } from "react"
import { useParams, useRouter } from "next/navigation"
import {
  ArrowLeft, CreditCard, Package, Wallet,
  AlertCircle, CheckCircle2, X, Banknote, Trash2, Pencil, Plus, Search,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Separator } from "@/components/ui/separator"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
  InputGroupText,
} from "@/components/ui/input-group"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { Spinner } from "@/components/ui/spinner"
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
import { PageWrapper } from "@/components/layout/PageWrapper"
import { CurrencyDisplay } from "@/components/shared/CurrencyDisplay"
import { LoadingSpinner } from "@/components/shared/LoadingSpinner"
import { ConfirmDialog } from "@/components/shared/ConfirmDialog"
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog"
import { ReceiptDialog, type ReceiptData } from "@/features/pos/components/ReceiptDialog"
import { useToast } from "@/hooks/useToast"
import { cn } from "@/lib/utils"
import { format } from "date-fns"
import { id as idLocale } from "date-fns/locale"

interface EditableItem {
  id: string
  productId: string
  productName: string
  productCode?: string
  unit?: string
  quantity: number
  originalQuantity: number
  sellPrice: number
  discountAmount: number
  stock: number
  reservedStock: number
}

interface ProductResult {
  id: string
  code: string
  name: string
  unit: string
  sellPrice: number
  stock: number
  reservedStock: number
}

interface Transaction {
  id: string
  code: string
  customerId: string | null
  customer: { id: string; name: string } | null
  subtotal: number
  discountAmount: number
  totalAmount: number
  confirmationStatus: string
  transactionDate: string
  items: EditableItem[]
}

interface DepositInfo {
  totalBalance: number
  deposits: { id: string; balance: number; source: string }[]
}

function generateSuggests(total: number): number[] {
  const suggests = new Set<number>()
  suggests.add(total)
  const roundings = [5_000, 10_000, 20_000, 50_000, 100_000]
  for (const r of roundings) {
    const rounded = Math.ceil(total / r) * r
    if (rounded > total) suggests.add(rounded)
    if (suggests.size >= 4) break
  }
  return Array.from(suggests).slice(0, 4)
}

function formatShort(amount: number): string {
  if (amount >= 1_000_000) return `${(amount / 1_000_000).toFixed(amount % 1_000_000 === 0 ? 0 : 1)}jt`
  if (amount >= 1_000) return `${(amount / 1_000).toFixed(amount % 1_000 === 0 ? 0 : 1)}rb`
  return amount.toLocaleString("id-ID")
}

function getAvailableQty(item: EditableItem): number {
  return Math.max(0, item.stock - item.reservedStock + item.originalQuantity)
}

// ── ProductSearch mini untuk tambah produk ────────────────────────────────────

function AddProductSearch({ onAdd }: { onAdd: (p: ProductResult) => void }) {
  const [search, setSearch] = useState("")
  const [results, setResults] = useState<ProductResult[]>([])
  const [showDropdown, setShowDropdown] = useState(false)
  const [isSearching, setIsSearching] = useState(false)
  const [activeIndex, setActiveIndex] = useState(-1)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!search.trim()) { setResults([]); setIsSearching(false); return }
    setIsSearching(true)
    const t = setTimeout(async () => {
      try {
        const res = await fetch(`/api/products?search=${encodeURIComponent(search)}&isActive=true&limit=8`)
        const json = await res.json()
        setResults(json.data ?? [])
        setActiveIndex(-1)
      } catch { setResults([]) }
      finally { setIsSearching(false) }
    }, 250)
    return () => clearTimeout(t)
  }, [search])

  function select(p: ProductResult) {
    onAdd(p)
    setSearch("")
    setResults([])
    setShowDropdown(false)
    setTimeout(() => inputRef.current?.focus(), 50)
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (!showDropdown || results.length === 0) return
    if (e.key === "ArrowDown") { e.preventDefault(); setActiveIndex((i) => Math.min(i + 1, results.length - 1)) }
    else if (e.key === "ArrowUp") { e.preventDefault(); setActiveIndex((i) => Math.max(i - 1, 0)) }
    else if (e.key === "Enter") { e.preventDefault(); if (activeIndex >= 0 && results[activeIndex]) select(results[activeIndex]) }
    else if (e.key === "Escape") { setShowDropdown(false); setActiveIndex(-1) }
  }

  return (
    <Popover open={showDropdown && !!search.trim()} onOpenChange={setShowDropdown}>
      <PopoverAnchor asChild>
        <InputGroup className="h-9 bg-background">
          <InputGroupAddon align="inline-start">
            <Search />
          </InputGroupAddon>
          <InputGroupInput
            ref={inputRef}
            value={search}
            autoComplete="off"
            placeholder="Cari produk untuk ditambahkan..."
            onChange={(e) => { setSearch(e.target.value); setShowDropdown(true) }}
            onFocus={() => search.trim() && setShowDropdown(true)}
            onKeyDown={handleKeyDown}
            autoFocus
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
              {results.map((p, i) => {
                const available = p.stock - (p.reservedStock ?? 0)
                const outOfStock = available <= 0
                return (
                  <CommandItem
                    key={p.id}
                    value={p.id}
                    disabled={outOfStock}
                    onSelect={() => { if (!outOfStock) select(p) }}
                    onMouseEnter={() => !outOfStock && setActiveIndex(i)}
                    className={cn(
                      "flex items-center gap-2 py-2",
                      i === activeIndex && "bg-muted text-foreground"
                    )}
                  >
                    <div className="flex-1 min-w-0">
                      <span className="font-medium truncate block">{p.name}</span>
                      <span className="text-xs text-muted-foreground font-mono">{p.code} · {p.unit}</span>
                    </div>
                    <div className="text-right shrink-0">
                      <CurrencyDisplay amount={p.sellPrice} className="text-xs font-semibold" />
                      <p className={`text-[10px] ${outOfStock ? "text-red-500" : "text-muted-foreground"}`}>
                        {outOfStock ? "Habis" : `Stok: ${available}`}
                      </p>
                    </div>
                  </CommandItem>
                )
              })}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}

// ── Main Page ─────────────────────────────────────────────────────────────────

export default function ConfirmTransactionPage() {
  const params = useParams()
  const router = useRouter()
  const toast = useToast()
  const id = params.id as string

  const [transaction, setTransaction] = useState<Transaction | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isCancelOpen, setIsCancelOpen] = useState(false)

  // Edit mode state
  const [isEditMode, setIsEditMode] = useState(false)
  const [editItems, setEditItems] = useState<EditableItem[]>([])
  const [discount, setDiscount] = useState(0)
  const [isSavingEdit, setIsSavingEdit] = useState(false)

  // Payment state
  const [paidAmount, setPaidAmount] = useState<number | "">("")
  const [paymentMethod, setPaymentMethod] = useState<"CASH" | "TRANSFER">("CASH")
  const [packingFee, setPackingFee] = useState(0)
  const [overpayAction, setOverpayAction] = useState<"return" | "deposit">("return")
  const [depositInfo, setDepositInfo] = useState<DepositInfo | null>(null)

  // Dialog konfirmasi sebelum submit
  const [showConfirmDialog, setShowConfirmDialog] = useState(false)
  // Struk setelah konfirmasi berhasil
  const [receiptData, setReceiptData] = useState<ReceiptData | null>(null)

  const paidInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    fetch(`/api/transactions/${id}`)
      .then((r) => r.json())
      .then((json) => {
        const trx = json.data
        if (!trx) { router.push("/transactions"); return }
        if (trx.confirmationStatus !== "DRAFT") {
          toast.error("Transaksi ini sudah dikonfirmasi atau dibatalkan")
          router.push("/transactions")
          return
        }
        setTransaction(trx)
        setEditItems(trx.items.map((i: any) => ({
          id: i.id,
          productId: i.productId,
          productName: i.productName,
          productCode: i.product?.code,
          unit: i.product?.unit,
          quantity: Number(i.quantity),
          originalQuantity: Number(i.quantity),
          sellPrice: Number(i.sellPrice),
          discountAmount: Number(i.discountAmount),
          stock: Number(i.product?.stock ?? 0),
          reservedStock: Number(i.product?.reservedStock ?? 0),
        })))
        setDiscount(Number(trx.discountAmount))
        if (trx.customerId) {
          fetch(`/api/customers/${trx.customerId}/deposit`)
            .then((r) => r.json())
            .then((json) => setDepositInfo(json.data ?? null))
            .catch(() => {})
        }
      })
      .catch(() => router.push("/transactions"))
      .finally(() => setIsLoading(false))
  }, [id]) // eslint-disable-line react-hooks/exhaustive-deps

  if (isLoading || !transaction) return <LoadingSpinner centered />

  // Kalkulasi real-time
  const subtotal = editItems.reduce(
    (s, i) => s + (i.sellPrice - i.discountAmount) * i.quantity, 0
  )
  const appliedDiscount = Math.min(discount, Math.max(0, subtotal))
  const isDiscountAdjusted = discount > appliedDiscount
  const totalAmount = subtotal - appliedDiscount + packingFee
  const paid = paidAmount === "" ? 0 : paidAmount
  const depositBalance = depositInfo?.totalBalance ?? 0
  const depositUsed = transaction.customerId ? Math.min(depositBalance, Math.max(0, totalAmount)) : 0
  const cashDueAfterDeposit = Math.max(0, totalAmount - depositUsed)
  const cashAppliedToInvoice = Math.min(paid, cashDueAfterDeposit)
  const effectivePaid = depositUsed + cashAppliedToInvoice
  const debtAmount = Math.max(0, cashDueAfterDeposit - paid)
  const overpayAmount = Math.max(0, paid - cashDueAfterDeposit)
  const isFullPay = debtAmount <= 0 && overpayAmount === 0
  const isWalkIn = !transaction.customerId
  const isAllDebt = paidAmount === "" && !isWalkIn && depositUsed <= 0
  const cashLabel = paidAmount === "" ? 0 : paid
  const suggests = cashDueAfterDeposit > 0 ? generateSuggests(cashDueAfterDeposit) : []

  const canConfirm = !isSubmitting && !isEditMode && editItems.length > 0 && totalAmount > 0 && (
    isWalkIn
      ? debtAmount <= 0 // walk-in wajib lunas
      : (isAllDebt || effectivePaid > 0) // customer boleh hutang, atau terbayar oleh tunai/deposit
  )

  function updateQty(idx: number, qty: number) {
    const item = editItems[idx]
    if (!item) return
    const available = getAvailableQty(item)
    if (available <= 0) {
      toast.error(`Stok ${item.productName} tidak tersedia`)
      return
    }
    const nextQty = Math.max(1, Math.min(qty, available))
    if (qty > available) {
      toast.error(`Stok ${item.productName} tidak cukup. Tersedia: ${available}`)
    }
    setEditItems((prev) => prev.map((item, i) =>
      i === idx ? { ...item, quantity: nextQty } : item
    ))
  }

  function removeItem(idx: number) {
    setEditItems((prev) => prev.filter((_, i) => i !== idx))
  }

  function addProduct(p: ProductResult) {
    // Jika produk sudah ada, tambah qty
    const existing = editItems.findIndex((i) => i.productId === p.id)
    if (existing >= 0) {
      const item = editItems[existing]
      const available = getAvailableQty(item)
      if (item.quantity >= available) {
        toast.error(`Stok ${item.productName} tidak cukup. Tersedia: ${available}`)
        return
      }
      setEditItems((prev) => prev.map((item, i) =>
        i === existing ? { ...item, quantity: item.quantity + 1 } : item
      ))
    } else {
      const available = p.stock - (p.reservedStock ?? 0)
      if (available <= 0) {
        toast.error(`Stok ${p.name} habis`)
        return
      }
      setEditItems((prev) => [...prev, {
        id: `new-${p.id}`,
        productId: p.id,
        productName: p.name,
        productCode: p.code,
        unit: p.unit,
        quantity: 1,
        originalQuantity: 0,
        sellPrice: p.sellPrice,
        discountAmount: 0,
        stock: p.stock,
        reservedStock: p.reservedStock ?? 0,
      }])
    }
  }

  async function handleToggleEditMode() {
    if (isEditMode) {
      // Selesai edit → simpan ke server
      setIsSavingEdit(true)
      try {
        const res = await fetch(`/api/transactions/${id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            items: editItems.map((i) => ({
              productId: i.productId,
              quantity: i.quantity,
              sellPrice: i.sellPrice,
              discountAmount: i.discountAmount,
            })),
            discountAmount: appliedDiscount,
          }),
        })
        const json = await res.json()
        if (!res.ok) throw new Error(json.error ?? "Gagal menyimpan perubahan")
        setDiscount(appliedDiscount)
        toast.success("Perubahan item berhasil disimpan")
        setIsEditMode(false)
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Terjadi kesalahan")
      } finally {
        setIsSavingEdit(false)
      }
    } else {
      setIsEditMode(true)
    }
  }

  async function handleConfirm() {
    if (isEditMode) {
      toast.error("Selesaikan edit item terlebih dahulu")
      return
    }
    if (totalAmount <= 0) {
      toast.error("Total transaksi harus lebih dari 0")
      return
    }
    if (isWalkIn && debtAmount > 0) {
      toast.error("Customer walk-in harus membayar lunas")
      return
    }
    // Buka dialog konfirmasi ringkasan dulu
    setShowConfirmDialog(true)
  }

  async function doConfirm() {
    setShowConfirmDialog(false)
    setIsSubmitting(true)
    try {
      const firstDeposit = depositInfo?.deposits[0]
      const res = await fetch(`/api/transactions/${id}/confirm`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          paidAmount: paid,
          paymentMethod,
          packingFee,
          overpayAction,
          depositUsed,
          depositId: firstDeposit ? firstDeposit.id : undefined,
          items: editItems.map((i) => ({
            productId: i.productId,
            quantity: i.quantity,
            sellPrice: i.sellPrice,
            discountAmount: i.discountAmount,
          })),
          discountAmount: appliedDiscount,
        }),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error ?? "Gagal konfirmasi")
      toast.success(`Transaksi ${transaction!.code} berhasil dikonfirmasi`)
      // Buka halaman print di tab baru, lalu tampilkan dialog pilihan
      window.open(`/print/receipt/${id}`, "_blank", "noopener,noreferrer")
      setReceiptData(json.data)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Terjadi kesalahan")
    } finally {
      setIsSubmitting(false)
    }
  }

  async function handleCancel() {
    try {
      const res = await fetch(`/api/transactions/${id}/cancel`, { method: "POST" })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error ?? "Gagal membatalkan")
      toast.success(`Order ${transaction!.code} dibatalkan`)
      router.push("/transactions")
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Terjadi kesalahan")
    }
  }

  return (
    <PageWrapper
      title={`Konfirmasi Order ${transaction.code}`}
      actions={
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => router.back()}>
            <ArrowLeft className="h-4 w-4 mr-1.5" />
            Kembali
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="text-destructive border-destructive/30 hover:bg-destructive/10"
            onClick={() => setIsCancelOpen(true)}
          >
            <X className="h-4 w-4 mr-1.5" />
            Batalkan Order
          </Button>
        </div>
      }
    >
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_360px] gap-6 items-start">
        {/* ── Kiri: Item order ── */}
        <div className="space-y-4">
              {/* Info order */}
          <Card className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-semibold">{transaction.code}</p>
                <p className="text-xs text-muted-foreground">
                  {format(new Date(transaction.transactionDate), "dd MMM yyyy HH:mm", { locale: idLocale })}
                </p>
              </div>
              <div className="text-right">
                <p className="text-xs text-muted-foreground">Customer</p>
                <p className="text-sm font-medium">{transaction.customer?.name ?? "Walk-in"}</p>
              </div>
            </div>
          </Card>

          {/* Tabel item */}
          <Card className="gap-0 py-0 overflow-visible">
            <div className="px-4 py-3 border-b bg-muted/30 flex items-center justify-between rounded-t-xl">
              <div className="flex items-center gap-2">
                <Package className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm font-semibold">Item Order</span>
              </div>
              <Button
                variant={isEditMode ? "default" : "outline"}
                size="sm"
                className="h-7 text-xs gap-1.5"
                onClick={handleToggleEditMode}
                disabled={isSavingEdit}
              >
                {isSavingEdit ? (
                  <><Spinner className="size-3.5" /> Menyimpan...</>
                ) : isEditMode ? (
                  <><CheckCircle2 className="h-3.5 w-3.5" /> Selesai Edit</>
                ) : (
                  <><Pencil className="h-3.5 w-3.5" /> Edit Item</>
                )}
              </Button>
            </div>

            {/* Header kolom */}
            <div className={`hidden sm:grid gap-2 px-4 py-2 bg-muted/20 text-xs font-semibold text-muted-foreground uppercase tracking-wide border-b ${
              isEditMode ? "grid-cols-[1fr_80px_90px_32px]" : "grid-cols-[1fr_60px_100px_90px]"
            }`}>
              <span>Produk</span>
              <span className="text-center">Qty</span>
              <span className="text-right">{isEditMode ? "Subtotal" : "Harga"}</span>
              {isEditMode ? <span /> : <span className="text-right">Subtotal</span>}
            </div>

            <div className="divide-y">
              {editItems.length === 0 ? (
                <div className="px-4 py-8 text-center">
                  <p className="text-sm text-muted-foreground">Tidak ada item</p>
                </div>
              ) : (
                editItems.map((item, idx) => {
                  const itemSubtotal = (item.sellPrice - item.discountAmount) * item.quantity
                  const availableQty = getAvailableQty(item)
                  return (
                    <div
                      key={item.id}
                      className={`grid gap-2 px-4 py-2.5 items-center text-sm ${
                        isEditMode ? "grid-cols-[1fr_80px_90px_32px]" : "grid-cols-[1fr_60px_100px_90px]"
                      }`}
                    >
                      {/* Nama produk */}
                      <div className="min-w-0">
                        <p className="font-medium truncate">{item.productName}</p>
                        {item.discountAmount > 0 && (
                          <p className="text-xs text-muted-foreground">
                            Disc: <CurrencyDisplay amount={item.discountAmount} className="text-xs" />
                          </p>
                        )}
                      </div>

                      {/* Qty — editable saat edit mode */}
                      {isEditMode ? (
                        <Input
                          type="number"
                          min={1}
                          max={availableQty}
                          value={item.quantity}
                          onChange={(e) => updateQty(idx, parseInt(e.target.value) || 1)}
                          onFocus={(e) => e.target.select()}
                          className="h-8 text-sm text-center px-1"
                        />
                      ) : (
                        <p className="text-center text-muted-foreground">{item.quantity}</p>
                      )}

                      {/* Harga / Subtotal */}
                      {isEditMode ? (
                        <CurrencyDisplay amount={itemSubtotal} className="text-right text-sm font-semibold" />
                      ) : (
                        <CurrencyDisplay amount={item.sellPrice} className="text-right text-sm" />
                      )}

                      {/* Subtotal (read mode) / Hapus (edit mode) */}
                      {isEditMode ? (
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 text-muted-foreground hover:text-destructive"
                          onClick={() => removeItem(idx)}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      ) : (
                        <CurrencyDisplay amount={itemSubtotal} className="text-right text-sm font-semibold" />
                      )}
                    </div>
                  )
                })
              )}
            </div>

            {/* Tambah produk — hanya saat edit mode */}
            {isEditMode && (
              <div className="px-4 py-3 border-t bg-muted/10 space-y-2 overflow-visible">
                <p className="text-xs font-semibold text-muted-foreground flex items-center gap-1.5">
                  <Plus className="h-3.5 w-3.5" />
                  Tambah Produk
                </p>
                <AddProductSearch onAdd={addProduct} />
              </div>
            )}

            {/* Footer subtotal */}
            <div className="flex items-center justify-between px-4 py-3 border-t bg-muted/20 rounded-b-xl">
              <span className="text-sm text-muted-foreground">{editItems.length} produk</span>
              <div className="flex items-center gap-2">
                <span className="text-sm text-muted-foreground">Subtotal:</span>
                <CurrencyDisplay amount={subtotal} className="text-base font-bold" />
              </div>
            </div>
          </Card>

          {/* Diskon order — hanya tampil saat edit mode */}
          {isEditMode && (
            <Card className="p-4 space-y-2">
              <Label className="text-xs">Diskon Order <span className="text-muted-foreground">(opsional)</span></Label>
              <InputGroup className="h-9">
                <InputGroupAddon align="inline-start">
                  <InputGroupText>Rp</InputGroupText>
                </InputGroupAddon>
                <InputGroupInput
                  type="number"
                  min={0}
                  placeholder="0"
                  value={discount || ""}
                  onChange={(e) => setDiscount(Math.max(0, parseFloat(e.target.value) || 0))}
                  onFocus={(e) => e.target.select()}
                />
              </InputGroup>
              {isDiscountAdjusted && (
                <p className="text-xs text-amber-600">
                  Diskon akan disimpan sebagai <CurrencyDisplay amount={appliedDiscount} className="text-xs" /> karena subtotal berubah.
                </p>
              )}
            </Card>
          )}
        </div>

        {/* ── Kanan: Panel pembayaran ── */}
        <Card className="lg:sticky lg:top-4 gap-0 py-0">
          <div className="px-4 py-3 border-b bg-muted/30 flex items-center gap-2">
            <CreditCard className="h-4 w-4 text-muted-foreground" />
            <span className="text-sm font-semibold">Konfirmasi Pembayaran</span>
          </div>

          <div className="p-4 space-y-4">
            {/* Ringkasan harga */}
            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Subtotal produk</span>
                <CurrencyDisplay amount={subtotal} />
              </div>
              {appliedDiscount > 0 && (
                <div className="flex justify-between text-red-600">
                  <span>Diskon</span>
                  <span>−<CurrencyDisplay amount={appliedDiscount} className="text-sm" /></span>
                </div>
              )}
              {isDiscountAdjusted && (
                <p className="text-xs text-amber-600">
                  Diskon order dibatasi sebesar subtotal produk.
                </p>
              )}
              {packingFee > 0 && (
                <div className="flex justify-between text-blue-600">
                  <span>Biaya packing</span>
                  <span>+<CurrencyDisplay amount={packingFee} className="text-sm" /></span>
                </div>
              )}
              <Separator />
              <div className="flex justify-between font-bold text-base">
                <span>Total</span>
                <CurrencyDisplay amount={totalAmount} className="font-bold" />
              </div>
            </div>

            {/* Biaya packing */}
            <div className="space-y-1.5">
              <Label className="text-xs">Biaya Packing <span className="text-muted-foreground">(opsional)</span></Label>
              <InputGroup className="h-9">
                <InputGroupAddon align="inline-start">
                  <InputGroupText>Rp</InputGroupText>
                </InputGroupAddon>
                <InputGroupInput
                  type="number"
                  min={0}
                  placeholder="0"
                  value={packingFee || ""}
                  onChange={(e) => setPackingFee(parseFloat(e.target.value) || 0)}
                  onFocus={(e) => e.target.select()}
                />
              </InputGroup>
            </div>

            <Separator />

            {/* Deposit customer */}
            {depositInfo && depositInfo.totalBalance > 0 && (
              <div className="space-y-2 rounded-lg bg-blue-50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-900/50 px-3 py-2.5">
                <div className="flex items-center gap-3">
                  <Wallet className="h-4 w-4 text-blue-600 shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold text-blue-700 dark:text-blue-400">Deposit Tersedia</p>
                    <CurrencyDisplay amount={depositInfo.totalBalance} className="text-sm font-bold text-blue-700 dark:text-blue-400" />
                    <p className="text-[11px] text-blue-700/80 dark:text-blue-300/80">Otomatis dipakai terlebih dulu</p>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2 text-[11px]">
                  <div className="rounded-md bg-white/70 dark:bg-blue-950/30 px-2 py-1.5">
                    <p className="text-blue-700/80 dark:text-blue-300/80">Dipakai transaksi ini</p>
                    <CurrencyDisplay amount={depositUsed} className="text-xs font-bold text-blue-700 dark:text-blue-400" />
                  </div>
                  <div className="rounded-md bg-white/70 dark:bg-blue-950/30 px-2 py-1.5">
                    <p className="text-blue-700/80 dark:text-blue-300/80">Sisa perlu dibayar</p>
                    <CurrencyDisplay amount={cashDueAfterDeposit} className="text-xs font-bold text-blue-700 dark:text-blue-400" />
                  </div>
                </div>
              </div>
            )}

            {/* Metode bayar */}
            <div className="space-y-1.5">
              <Label className="text-xs">Metode Pembayaran</Label>
              <ToggleGroup
                type="single"
                variant="outline"
                value={paymentMethod}
                onValueChange={(v) => {
                  if (v) setPaymentMethod(v as "CASH" | "TRANSFER")
                }}
                className="grid w-full grid-cols-2"
              >
                {(["CASH", "TRANSFER"] as const).map((m) => (
                  <ToggleGroupItem key={m} value={m} className="w-full text-xs">
                    {m === "CASH" ? "Tunai" : "Transfer"}
                  </ToggleGroupItem>
                ))}
              </ToggleGroup>
            </div>

            {/* Nominal bayar */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <Label className="text-xs">Nominal Bayar</Label>
                {!isWalkIn && (
                  <span className="text-xs text-muted-foreground text-right">
                    Kosong = tanpa tunai {depositUsed > 0 ? "(deposit tetap dipakai)" : "(jadi hutang jika kurang)"}
                  </span>
                )}
              </div>
              <InputGroup className="h-12">
                <InputGroupAddon align="inline-start">
                  <InputGroupText>Rp</InputGroupText>
                </InputGroupAddon>
                <InputGroupInput
                  ref={paidInputRef}
                  type="number"
                  min={0}
                  placeholder={cashDueAfterDeposit <= 0 ? "Opsional, akan jadi kelebihan" : isWalkIn ? "Wajib diisi" : "Kosong/0 = tanpa tunai"}
                  value={paidAmount === "" ? "" : paidAmount}
                  onChange={(e) => setPaidAmount(e.target.value === "" ? "" : parseFloat(e.target.value) || 0)}
                  onFocus={(e) => e.target.select()}
                  className="text-xl font-bold"
                  autoFocus
                />
              </InputGroup>
              <div className="flex flex-wrap gap-1.5">
                {!isWalkIn && (
                  <Button
                    type="button"
                    size="xs"
                    variant="outline"
                    onClick={() => setPaidAmount("")}
                    className={cn(
                      "rounded-full",
                      paidAmount === "" &&
                        "border-orange-400 bg-orange-50 text-orange-700 hover:bg-orange-100 dark:bg-orange-950/30 dark:text-orange-400"
                    )}
                  >
                    {depositUsed > 0 ? "Tanpa tunai" : "Hutang"}
                  </Button>
                )}
                {suggests.map((s) => (
                  <Button
                    key={s}
                    type="button"
                    size="xs"
                    variant={paidAmount === s ? "default" : "outline"}
                    onClick={() => setPaidAmount(s)}
                    className="rounded-full"
                  >
                    {s === cashDueAfterDeposit ? (
                      <span className="flex items-center gap-1">
                        <span className="text-[10px] opacity-70">Pas</span>
                        {formatShort(s)}
                      </span>
                    ) : formatShort(s)}
                  </Button>
                ))}
              </div>
            </div>

            {/* Status kalkulasi */}
            {(paid > 0 || depositUsed > 0 || isAllDebt) && (
              <div className={`rounded-lg border p-3 space-y-1.5 text-sm ${
                isAllDebt
                  ? "bg-orange-50 dark:bg-orange-950/20 border-orange-200 dark:border-orange-900/50"
                  : overpayAmount > 0
                  ? "bg-blue-50 dark:bg-blue-950/20 border-blue-200 dark:border-blue-900/50"
                  : isFullPay
                  ? "bg-green-50 dark:bg-green-950/20 border-green-200 dark:border-green-900/50"
                  : "bg-orange-50 dark:bg-orange-950/20 border-orange-200 dark:border-orange-900/50"
              }`}>
                {isAllDebt && (
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5 text-orange-700 dark:text-orange-400 font-medium">
                      <AlertCircle className="h-3.5 w-3.5" />
                      Semua jadi hutang
                    </span>
                    <CurrencyDisplay amount={totalAmount} className="text-sm font-bold text-orange-700 dark:text-orange-400" />
                  </div>
                )}
                {!isAllDebt && depositUsed > 0 && (
                  <div className="flex items-center justify-between">
                    <span className="text-blue-700 dark:text-blue-400 font-medium">Dipakai dari deposit</span>
                    <CurrencyDisplay amount={depositUsed} className="text-sm font-bold text-blue-700 dark:text-blue-400" />
                  </div>
                )}
                {!isAllDebt && depositUsed > 0 && (
                  <div className="flex items-center justify-between">
                    <span className="text-foreground/80">Sisa perlu dibayar</span>
                    <CurrencyDisplay amount={cashDueAfterDeposit} className="text-sm font-semibold" />
                  </div>
                )}
                {!isAllDebt && (
                  <div className="flex items-center justify-between">
                    <span className="text-foreground/80">Tunai/Transfer</span>
                    <CurrencyDisplay amount={cashLabel} className="text-sm font-semibold" />
                  </div>
                )}
                {!isAllDebt && debtAmount > 0 && (
                  <div className="flex items-center justify-between">
                    <span className={`flex items-center gap-1.5 font-medium ${isWalkIn ? "text-destructive" : "text-orange-700 dark:text-orange-400"}`}>
                      <AlertCircle className="h-3.5 w-3.5" />
                      {isWalkIn ? "Walk-in harus lunas" : "Hutang"}
                    </span>
                    {!isWalkIn && <CurrencyDisplay amount={debtAmount} className="text-sm font-bold text-orange-700 dark:text-orange-400" />}
                  </div>
                )}
                {!isAllDebt && isFullPay && (
                  <div className="flex items-center gap-1.5 text-green-700 dark:text-green-400 font-medium">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Lunas
                  </div>
                )}
                {!isAllDebt && overpayAmount > 0 && (
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5 text-blue-700 dark:text-blue-400 font-medium">
                      <Wallet className="h-3.5 w-3.5" />
                      Kelebihan tunai
                    </span>
                    <CurrencyDisplay amount={overpayAmount} className="text-sm font-bold text-blue-700 dark:text-blue-400" />
                  </div>
                )}
                {!isAllDebt && overpayAmount > 0 && cashDueAfterDeposit <= 0 && (
                  <p className="text-xs text-blue-700/80 dark:text-blue-300/80">
                    Deposit sudah menutup transaksi. Nominal tunai/transfer ini akan diproses sebagai kelebihan bayar.
                  </p>
                )}
              </div>
            )}

            {/* Overpay action */}
            {overpayAmount > 0 && transaction.customerId && (
              <div className="rounded-lg border p-3 space-y-2">
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                  Kelebihan: <CurrencyDisplay amount={overpayAmount} className="text-xs font-bold text-foreground" />
                </p>
                <ToggleGroup
                  type="single"
                  variant="outline"
                  value={overpayAction}
                  onValueChange={(v) => {
                    if (v) setOverpayAction(v as "return" | "deposit")
                  }}
                  className="grid w-full grid-cols-2"
                >
                  <ToggleGroupItem value="return" className="w-full text-xs gap-1.5">
                    <Banknote className="h-3.5 w-3.5" />
                    Kembalikan
                  </ToggleGroupItem>
                  <ToggleGroupItem value="deposit" className="w-full text-xs gap-1.5">
                    <Wallet className="h-3.5 w-3.5" />
                    Deposit
                  </ToggleGroupItem>
                </ToggleGroup>
              </div>
            )}

            <Button
              className="w-full h-11 gap-2 text-base font-semibold"
              disabled={!canConfirm}
              onClick={handleConfirm}
            >
              {isSubmitting
                ? <><Spinner /> Memproses...</>
                : <><CheckCircle2 className="h-4 w-4" /> Konfirmasi Pembayaran</>
              }
            </Button>

            {isEditMode && (
              <p className="text-xs text-center text-amber-600">
                Selesaikan edit item terlebih dahulu sebelum konfirmasi pembayaran.
              </p>
            )}
            {!isEditMode && totalAmount <= 0 && (
              <p className="text-xs text-center text-destructive">
                Total transaksi harus lebih dari 0.
              </p>
            )}
            {isAllDebt && (
              <p className="text-xs text-center text-muted-foreground">
                Seluruh tagihan akan dicatat sebagai hutang customer
              </p>
            )}
          </div>
        </Card>
      </div>

      <ConfirmDialog
        open={isCancelOpen}
        onConfirm={handleCancel}
        onCancel={() => setIsCancelOpen(false)}
        title="Batalkan Order"
        description={`Order ${transaction.code} akan dibatalkan dan stok yang di-reserve akan dilepas. Lanjutkan?`}
        confirmLabel="Ya, Batalkan"
      />

      {/* Dialog konfirmasi ringkasan sebelum submit */}
      <Dialog open={showConfirmDialog} onOpenChange={setShowConfirmDialog}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5 text-primary" />
              Konfirmasi Transaksi
            </DialogTitle>
            <DialogDescription>
              Periksa kembali ringkasan sebelum dikonfirmasi
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3">
            {/* Info order */}
            <div className="rounded-lg bg-muted/50 px-3 py-2.5 space-y-1 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Order</span>
                <span className="font-mono font-semibold">{transaction.code}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Customer</span>
                <span className="font-medium">{transaction.customer?.name ?? "Walk-in"}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Jumlah produk</span>
                <span>{editItems.length} item</span>
              </div>
            </div>

            {/* Ringkasan harga */}
            <div className="rounded-lg border px-3 py-2.5 space-y-1.5 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Subtotal</span>
                <CurrencyDisplay amount={subtotal} />
              </div>
              {appliedDiscount > 0 && (
                <div className="flex justify-between text-red-600">
                  <span>Diskon</span>
                  <span>−<CurrencyDisplay amount={appliedDiscount} className="text-sm" /></span>
                </div>
              )}
              {isDiscountAdjusted && (
                <p className="text-xs text-amber-600">
                  Diskon order dibatasi sebesar subtotal produk.
                </p>
              )}
              {packingFee > 0 && (
                <div className="flex justify-between text-blue-600">
                  <span>Biaya packing</span>
                  <span>+<CurrencyDisplay amount={packingFee} className="text-sm" /></span>
                </div>
              )}
              <Separator />
              <div className="flex justify-between font-bold">
                <span>Total</span>
                <CurrencyDisplay amount={totalAmount} className="font-bold" />
              </div>
            </div>

            {/* Ringkasan pembayaran */}
            <div className="rounded-lg border px-3 py-2.5 space-y-1.5 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Metode</span>
                <span>{paymentMethod === "CASH" ? "Tunai" : "Transfer"}</span>
              </div>
              {isAllDebt ? (
                <div className="flex justify-between font-semibold text-orange-600 dark:text-orange-400">
                  <span>Status</span>
                  <span>Hutang semua</span>
                </div>
              ) : (
                <>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Tunai/Transfer</span>
                    <CurrencyDisplay amount={cashLabel} />
                  </div>
                  {depositUsed > 0 && (
                    <div className="flex justify-between text-blue-600">
                      <span>Deposit dipakai</span>
                      <CurrencyDisplay amount={depositUsed} className="text-sm" />
                    </div>
                  )}
                  {depositUsed > 0 && (
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Sisa setelah deposit</span>
                      <CurrencyDisplay amount={cashDueAfterDeposit} className="text-sm" />
                    </div>
                  )}
                  {debtAmount > 0 && (
                    <div className="flex justify-between font-semibold text-orange-600 dark:text-orange-400">
                      <span>Hutang</span>
                      <CurrencyDisplay amount={debtAmount} className="text-sm font-semibold" />
                    </div>
                  )}
                  {overpayAmount > 0 && (
                    <div className="flex justify-between font-semibold text-green-600">
                      <span>{overpayAction === "deposit" ? "Kelebihan ke deposit" : "Kembalian"}</span>
                      <CurrencyDisplay amount={overpayAmount} className="text-sm font-semibold" />
                    </div>
                  )}
                  {overpayAmount > 0 && cashDueAfterDeposit <= 0 && (
                    <p className="text-xs text-blue-700 dark:text-blue-400">
                      Deposit sudah cukup. Tunai/transfer yang diinput akan menjadi kelebihan bayar.
                    </p>
                  )}
                  {isFullPay && debtAmount === 0 && overpayAmount === 0 && (
                    <div className="flex justify-between font-semibold text-green-600">
                      <span>Status</span>
                      <span>Lunas</span>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setShowConfirmDialog(false)}
              disabled={isSubmitting}
            >
              Periksa Lagi
            </Button>
            <Button
              className="gap-2"
              onClick={doConfirm}
              disabled={isSubmitting}
            >
              {isSubmitting
                ? <><Spinner /> Memproses...</>
                : <><CheckCircle2 className="h-4 w-4" /> Ya, Konfirmasi</>
              }
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Struk setelah konfirmasi berhasil */}
      <ReceiptDialog
        open={!!receiptData}
        onOpenChange={(open) => {
          if (!open) {
            setReceiptData(null)
            router.push(`/transactions/${id}`)
          }
        }}
        transaction={receiptData}
        onNewTransaction={() => {
          setReceiptData(null)
          router.push("/pos")
        }}
        newTransactionLabel="Order Baru"
      />
    </PageWrapper>
  )
}
