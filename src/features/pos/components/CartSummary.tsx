"use client"

import { Separator } from "@/components/ui/separator"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
  InputGroupText,
} from "@/components/ui/input-group"
import { CurrencyDisplay } from "@/components/shared/CurrencyDisplay"
import { useCartStore } from "../stores/cart.store"

export function CartSummary() {
  const { discountAmount, setDiscount, subtotal, totalAmount, items } = useCartStore()
  const sub = subtotal()
  const total = totalAmount()
  const isEmpty = items.length === 0

  if (isEmpty) {
    return (
      <p className="text-xs text-muted-foreground text-center py-2">
        Tambahkan produk untuk melihat ringkasan
      </p>
    )
  }

  return (
    <div className="space-y-2.5">
      <div className="flex justify-between text-sm">
        <span className="text-muted-foreground">Subtotal</span>
        <CurrencyDisplay amount={sub} className="text-sm" />
      </div>

      {/* Diskon total */}
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm text-muted-foreground shrink-0">Diskon</span>
        <InputGroup className="w-36">
          <InputGroupAddon align="inline-start">
            <InputGroupText className="text-xs">Rp</InputGroupText>
          </InputGroupAddon>
          <InputGroupInput
            type="number"
            min={0}
            value={discountAmount || ""}
            onChange={(e) => setDiscount(Number(e.target.value))}
            className="text-right"
            placeholder="0"
          />
        </InputGroup>
      </div>

      <Separator />

      <div className="flex justify-between items-center">
        <span className="text-sm font-semibold">Total</span>
        <CurrencyDisplay amount={total} className="text-lg font-bold" />
      </div>
    </div>
  )
}
