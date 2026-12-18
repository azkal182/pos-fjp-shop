"use client"

import { useState, useEffect } from "react"
import { Trash2, ClipboardList, ArrowRight, ScanSearch, ShoppingCart, Banknote } from "lucide-react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { Badge } from "@/components/ui/badge"
import { Spinner } from "@/components/ui/spinner"
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog"
import { ConfirmDialog } from "@/components/shared/ConfirmDialog"
import { EmptyState } from "@/components/shared/EmptyState"
import { CurrencyDisplay } from "@/components/shared/CurrencyDisplay"
import { ProductSearch } from "@/features/pos/components/ProductSearch"
import { CartItem } from "@/features/pos/components/CartItem"
import { CartSummary } from "@/features/pos/components/CartSummary"
import { CustomerSelect } from "@/features/pos/components/CustomerSelect"
import { useCartStore } from "@/features/pos/stores/cart.store"
import { useToast } from "@/hooks/useToast"

interface CashierPanelProps {
  total: number
  cartEmpty: boolean
  isSubmitting: boolean
  customerId: string | null
  walkInSelected: boolean
  onSaveDraft: () => void
}

function CashierPanel({
  total,
  cartEmpty,
  isSubmitting,
  customerId,
  walkInSelected,
  onSaveDraft,
}: CashierPanelProps) {
  return (
    <>
      <div className="flex-1 overflow-y-auto overflow-x-visible px-4 py-4 space-y-5">
        <div>
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">Customer</p>
          <CustomerSelect />
        </div>
        <Separator />
        <div>
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3">Ringkasan</p>
          <CartSummary />
        </div>
      </div>
      <div className="border-t bg-muted/20 p-4 space-y-3 sticky bottom-0">
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium text-muted-foreground">Total Produk</span>
          <CurrencyDisplay
            amount={total}
            className={`text-xl font-bold ${cartEmpty ? "text-muted-foreground" : "text-foreground"}`}
          />
        </div>
        <p className="text-xs text-muted-foreground text-center">Biaya packing &amp; pembayaran diisi saat konfirmasi</p>
        {!customerId && !walkInSelected && (
          <p className="text-xs text-amber-600 text-center">Pilih customer terlebih dahulu (termasuk Walk-in)</p>
        )}
        <Button
          className="w-full h-11 text-sm font-semibold gap-2"
          disabled={cartEmpty || isSubmitting || (!customerId && !walkInSelected)}
          onClick={onSaveDraft}
        >
          {isSubmitting ? <Spinner /> : <ClipboardList className="h-4 w-4" />}
          {isSubmitting ? "Menyimpan..." : "Simpan Order"}
        </Button>
      </div>
    </>
  )
}

export default function POSPage() {
  const router = useRouter()
  const toast = useToast()
  const { items, customerId, walkInSelected, discountAmount, totalAmount, clearCart } = useCartStore()

  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isPanelOpen, setIsPanelOpen] = useState(false)
  const [isClearConfirmOpen, setIsClearConfirmOpen] = useState(false)
  // Dialog setelah simpan draft
  const [savedDraft, setSavedDraft] = useState<{ id: string; code: string } | null>(null)

  const total = totalAmount()
  const cartEmpty = items.length === 0
  const totalQty = items.reduce((s, i) => s + i.quantity, 0)
  const totalProducts = items.length

  useEffect(() => {
    function handleBeforeUnload(e: BeforeUnloadEvent) {
      if (items.length > 0) {
        e.preventDefault()
        e.returnValue = ""
      }
    }
    window.addEventListener("beforeunload", handleBeforeUnload)
    return () => window.removeEventListener("beforeunload", handleBeforeUnload)
  }, [items.length])

  async function handleSaveDraft() {
    setIsSubmitting(true)
    try {
      const payload = {
        customerId: walkInSelected ? undefined : (customerId ?? undefined),
        items: items.map((i) => ({
          productId: i.productId,
          quantity: i.quantity,
          sellPrice: i.sellPrice,
          discountAmount: i.discountAmount,
        })),
        discountAmount,
      }
      const res = await fetch("/api/transactions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error ?? "Gagal menyimpan order")

      clearCart()
      setIsPanelOpen(false)
      // Tampilkan dialog pilihan
      setSavedDraft({ id: json.data.id, code: json.data.code })
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Terjadi kesalahan")
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="min-h-[calc(100vh-57px)] bg-muted/20 p-3 sm:p-4">
      <div>
        <Card className="mb-4 py-3">
          <CardHeader className="px-4 py-0">
            <CardTitle className="text-lg">POS Kasir</CardTitle>
            <CardDescription className="text-xs">
              Buat draft transaksi, lalu konfirmasi pembayaran di langkah berikutnya
            </CardDescription>
          </CardHeader>
        </Card>
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_330px] gap-4 items-start">
          {/* ── Kolom kiri: Search + Cart ── */}
          <Card className="gap-0 py-0 overflow-visible">
            <div className="px-4 py-3 border-b bg-muted/30 flex items-center gap-2 rounded-t-xl">
              <ScanSearch className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm font-semibold">Tambah Item</span>
            </div>
            <div className="p-3 sm:p-4 border-b relative z-20">
              <ProductSearch />
            </div>

            <div className="px-4 py-3 border-b bg-muted/20 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShoppingCart className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm font-semibold">Keranjang</span>
                {!cartEmpty && <Badge variant="secondary" className="text-xs">{totalProducts}</Badge>}
              </div>
              {!cartEmpty && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-7 text-xs text-destructive hover:text-destructive gap-1 px-2"
                  onClick={() => setIsClearConfirmOpen(true)}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Kosongkan
                </Button>
              )}
            </div>

            <div className="max-h-[56vh] overflow-y-auto">
              {cartEmpty ? (
                <div className="py-10">
                  <EmptyState
                    title="Keranjang kosong"
                    description="Cari produk di atas untuk mulai transaksi"
                  />
                </div>
              ) : (
                <>
                  <div className="hidden sm:grid grid-cols-[1fr_90px_140px_120px] gap-2 px-4 py-2 bg-muted/30 border-b text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                    <span>Produk</span>
                    <span className="text-center">Qty</span>
                    <span>Discount</span>
                    <span className="text-right">Subtotal</span>
                  </div>
                  <div className="divide-y">
                    {items.map((item) => (
                      <CartItem key={item.productId} item={item} />
                    ))}
                  </div>
                </>
              )}
            </div>

            <div className="px-4 py-3 border-t bg-muted/20 flex items-center justify-between gap-2 rounded-b-xl">
              {!cartEmpty ? (
                <p className="text-xs text-muted-foreground">
                  <span className="font-semibold text-foreground">{totalProducts}</span> produk
                  {" · "}
                  <span className="font-semibold text-foreground">{totalQty}</span> item
                </p>
              ) : (
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-7 text-xs gap-1.5 text-muted-foreground"
                  onClick={() => router.push("/transactions/pending")}
                >
                  <ClipboardList className="h-3.5 w-3.5" />
                  Lihat Order Pending
                </Button>
              )}

              <Button
                variant="default"
                size="sm"
                className="lg:hidden gap-2 h-9"
                disabled={cartEmpty}
                onClick={() => setIsPanelOpen(true)}
              >
                <Banknote className="h-4 w-4" />
                Kasir
                {!cartEmpty && (
                  <Badge variant="secondary" className="ml-1 h-5 px-1.5 text-xs">
                    {totalQty}
                  </Badge>
                )}
              </Button>
            </div>
          </Card>

          {/* ── Desktop: Panel kasir ── */}
          <div className="hidden lg:block lg:sticky lg:top-4">
            <Card className="gap-0 py-0 h-[calc(100vh-180px)] flex flex-col">
              <div className="px-4 py-3 border-b bg-muted/30 flex items-center justify-between">
                <h2 className="font-semibold text-sm">Panel Kasir</h2>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-7 text-xs gap-1 text-muted-foreground"
                  onClick={() => router.push("/transactions/pending")}
                >
                  <ClipboardList className="h-3.5 w-3.5" />
                  Draft
                </Button>
              </div>
              <CashierPanel
                total={total}
                cartEmpty={cartEmpty}
                isSubmitting={isSubmitting}
                customerId={customerId}
                walkInSelected={walkInSelected}
                onSaveDraft={handleSaveDraft}
              />
            </Card>
          </div>
        </div>
      </div>

      {/* ── Mobile: Panel kasir (bottom sheet) ── */}
      <Sheet open={isPanelOpen} onOpenChange={setIsPanelOpen}>
        <SheetContent side="bottom" className="h-[85vh] flex flex-col gap-0 p-0 rounded-t-xl">
          <SheetHeader className="px-4 py-3 pr-12 border-b">
            <div className="flex items-center justify-between">
              <SheetTitle className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
                Panel Kasir
              </SheetTitle>
              <Button
                variant="ghost"
                size="sm"
                className="h-7 text-xs gap-1 text-muted-foreground"
                onClick={() => { setIsPanelOpen(false); router.push("/transactions/pending") }}
              >
                <ClipboardList className="h-3.5 w-3.5" />
                Draft
              </Button>
            </div>
          </SheetHeader>
          <CashierPanel
            total={total}
            cartEmpty={cartEmpty}
            isSubmitting={isSubmitting}
            customerId={customerId}
            walkInSelected={walkInSelected}
            onSaveDraft={handleSaveDraft}
          />
        </SheetContent>
      </Sheet>

      {/* Confirm kosongkan keranjang */}
      <ConfirmDialog
        open={isClearConfirmOpen}
        onConfirm={() => { clearCart(); setIsClearConfirmOpen(false) }}
        onCancel={() => setIsClearConfirmOpen(false)}
        title="Kosongkan Keranjang"
        description="Semua item di keranjang akan dihapus. Lanjutkan?"
        confirmLabel="Kosongkan"
      />

      {/* Dialog setelah simpan draft */}
      <Dialog open={!!savedDraft} onOpenChange={(open) => !open && setSavedDraft(null)}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <ClipboardList className="h-5 w-5 text-primary" />
              Order Berhasil Disimpan
            </DialogTitle>
            <DialogDescription>
              Order <span className="font-mono font-semibold">{savedDraft?.code}</span> tersimpan sebagai draft.
              Lanjut ke konfirmasi sekarang atau nanti?
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-2 pt-1">
            <Button
              className="w-full gap-2"
              onClick={() => {
                setSavedDraft(null)
                router.push(`/transactions/${savedDraft?.id}/confirm`)
              }}
            >
              <ArrowRight className="h-4 w-4" />
              Konfirmasi Sekarang
            </Button>
            <Button
              variant="outline"
              className="w-full gap-2"
              onClick={() => {
                setSavedDraft(null)
                router.push("/transactions/pending")
              }}
            >
              <ClipboardList className="h-4 w-4" />
              Lihat Semua Draft
            </Button>
            <Button
              variant="ghost"
              className="w-full text-muted-foreground"
              onClick={() => setSavedDraft(null)}
            >
              Tetap di Kasir
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
