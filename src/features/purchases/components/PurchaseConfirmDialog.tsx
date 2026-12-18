"use client"

/**
 * PurchaseConfirmDialog
 * Dialog konfirmasi sebelum simpan pembelian.
 * Upload foto nota vendor WAJIB sebelum bisa simpan.
 */

import { useState } from "react"
import { CheckCircle2, AlertCircle, ImageIcon } from "lucide-react"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Separator } from "@/components/ui/separator"
import { Spinner } from "@/components/ui/spinner"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { CurrencyDisplay } from "@/components/shared/CurrencyDisplay"
import { ImageUpload } from "@/components/shared/ImageUpload"

interface CartItem {
  uid: string
  productName: string
  productCode: string
  unit: string
  quantity: number
  buyPrice: number
}

interface PurchaseConfirmDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  vendorName: string
  purchaseDate: string
  cart: CartItem[]
  cartTotal: number
  paidAmount: number | undefined
  vendorDeposit: number
  paymentMethod: string
  isSubmitting: boolean
  onConfirm: (receiptImageUrl: string) => void
}

export function PurchaseConfirmDialog({
  open,
  onOpenChange,
  vendorName,
  purchaseDate,
  cart,
  cartTotal,
  paidAmount,
  vendorDeposit,
  paymentMethod,
  isSubmitting,
  onConfirm,
}: PurchaseConfirmDialogProps) {
  const [receiptImageUrl, setReceiptImageUrl] = useState<string | null>(null)
  const [showError, setShowError] = useState(false)

  const cashPaid = paidAmount ?? 0
  const depositUsed = Math.min(cartTotal, vendorDeposit)
  const depositRemaining = Math.max(0, vendorDeposit - depositUsed)
  const effectivePaid = cashPaid + depositUsed
  const debtAmount = Math.max(0, cartTotal - effectivePaid)
  const overpay = Math.max(0, effectivePaid - cartTotal)
  const isFullPaid = effectivePaid >= cartTotal && overpay === 0
  const isDebt = debtAmount > 0
  const paymentLabel = paymentMethod === "CASH" ? "Tunai" : "Transfer"

  function handleConfirm() {
    if (!receiptImageUrl) {
      setShowError(true)
      return
    }
    setShowError(false)
    onConfirm(receiptImageUrl)
  }

  function handleClose() {
    if (!isSubmitting) {
      setReceiptImageUrl(null)
      setShowError(false)
      onOpenChange(false)
    }
  }

  function handleImageChange(url: string | null) {
    setReceiptImageUrl(url)
    if (url) setShowError(false)
  }

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md max-h-[90vh] flex flex-col overflow-hidden">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {isDebt ? (
              <AlertCircle className="h-5 w-5 text-orange-500" />
            ) : (
              <CheckCircle2 className="h-5 w-5 text-green-500" />
            )}
            Konfirmasi Pembelian
          </DialogTitle>
          <DialogDescription>
            Periksa kembali dan upload foto nota vendor sebelum menyimpan.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 overflow-y-auto pr-1 flex-1">
          {/* Info vendor & tanggal */}
          <div className="rounded-lg bg-muted/40 border p-3 space-y-1.5 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Vendor</span>
              <span className="font-semibold">{vendorName}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Tanggal</span>
              <span>{purchaseDate}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Jumlah Item</span>
              <span>{cart.length} jenis produk</span>
            </div>
          </div>

          {/* Daftar item */}
          <div className="space-y-1">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
              Item Pembelian
            </p>
            <div className="rounded-lg border divide-y max-h-40 overflow-y-auto">
              {cart.map((item) => (
                <div key={item.uid} className="flex items-center justify-between px-3 py-2 text-sm">
                  <div className="min-w-0 flex-1">
                    <p className="font-medium truncate">{item.productName}</p>
                    <p className="text-xs text-muted-foreground">
                      {item.quantity} {item.unit} × <CurrencyDisplay amount={item.buyPrice} className="text-xs" />
                    </p>
                  </div>
                  <CurrencyDisplay
                    amount={item.quantity * item.buyPrice}
                    className="text-sm font-semibold shrink-0 ml-2"
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Summary pembayaran */}
          <div className="rounded-lg border p-3 space-y-2 text-sm">
            <div className="flex justify-between font-bold text-base">
              <span>Total Pembelian</span>
              <CurrencyDisplay amount={cartTotal} className="font-bold" />
            </div>
            <Separator />
            {depositUsed > 0 && (
              <>
                <div className="flex justify-between">
                  <span className="text-blue-700 dark:text-blue-400">Dipakai dari deposit</span>
                  <CurrencyDisplay amount={depositUsed} className="text-blue-700 dark:text-blue-400 font-semibold" />
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-blue-700/80 dark:text-blue-300/80">Sisa saldo deposit</span>
                  <CurrencyDisplay amount={depositRemaining} className="text-blue-700/90 dark:text-blue-300/90 font-semibold" />
                </div>
              </>
            )}
            <div className="flex justify-between">
              <span className="text-muted-foreground">Bayar ({paymentLabel})</span>
              <CurrencyDisplay amount={cashPaid} />
            </div>
            {debtAmount > 0 && (
              <div className="flex justify-between font-semibold text-orange-600">
                <span>Hutang ke Vendor</span>
                <CurrencyDisplay amount={debtAmount} className="font-semibold text-orange-600" />
              </div>
            )}
            {overpay > 0 && (
              <div className="flex justify-between font-semibold text-blue-600">
                <span>Kelebihan → Deposit</span>
                <CurrencyDisplay amount={overpay} className="font-semibold text-blue-600" />
              </div>
            )}
          </div>

          {/* Status badge */}
          <Alert
            className={
              isFullPaid
                ? "bg-green-50 dark:bg-green-950/20 border-green-200 dark:border-green-900/50 text-green-700 dark:text-green-400"
                : overpay > 0
                ? "bg-blue-50 dark:bg-blue-950/20 border-blue-200 dark:border-blue-900/50 text-blue-700 dark:text-blue-400"
                : "bg-orange-50 dark:bg-orange-950/20 border-orange-200 dark:border-orange-900/50 text-orange-700 dark:text-orange-400"
            }
          >
            {isFullPaid || overpay > 0 ? <CheckCircle2 /> : <AlertCircle />}
            <AlertDescription className="text-current font-medium">
              {isFullPaid
                ? "Pembelian akan dicatat sebagai LUNAS"
                : overpay > 0
                ? `Kelebihan Rp ${overpay.toLocaleString("id-ID")} otomatis jadi deposit vendor`
                : `Hutang Rp ${debtAmount.toLocaleString("id-ID")} akan dicatat ke buku hutang vendor`}
            </AlertDescription>
          </Alert>

          <Separator />

          {/* Upload nota — WAJIB */}
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <ImageIcon className={`h-4 w-4 ${showError ? "text-destructive" : "text-muted-foreground"}`} />
              <Label className={showError ? "text-destructive" : undefined}>
                Foto Nota Vendor
              </Label>
              <span className="text-xs font-semibold text-destructive">* wajib</span>
            </div>
            <p className="text-xs text-muted-foreground">
              Upload foto nota/invoice vendor sebagai bukti transaksi pembelian.
            </p>

            <div className={showError ? "rounded-lg ring-2 ring-destructive ring-offset-1" : ""}>
              <ImageUpload
                value={receiptImageUrl}
                onChange={handleImageChange}
                folder="purchase-receipts"
                label=""
                hint="JPG, PNG, WebP. Maks 5 MB."
              />
            </div>

            {showError && (
              <p className="text-xs text-destructive flex items-center gap-1.5">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                Foto nota wajib diupload sebelum menyimpan pembelian
              </p>
            )}
          </div>
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={handleClose}
            disabled={isSubmitting}
          >
            Periksa Lagi
          </Button>
          <Button
            className="gap-2"
            onClick={handleConfirm}
            disabled={isSubmitting}
          >
            {isSubmitting ? (
              <><Spinner /> Menyimpan...</>
            ) : (
              <><CheckCircle2 className="h-4 w-4" /> Ya, Simpan</>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
