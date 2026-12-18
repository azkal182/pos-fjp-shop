"use client"

import { useEffect, useState } from "react"
import { X, AlertCircle, User, ChevronsUpDown } from "lucide-react"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { Spinner } from "@/components/ui/spinner"
import { CurrencyDisplay } from "@/components/shared/CurrencyDisplay"
import { useCartStore } from "../stores/cart.store"

interface Customer {
  id: string
  name: string
  phone: string | null
  totalOutstanding: number
}

export function CustomerSelect() {
  const {
    customerId, customerName, customerHasDebt, customerOutstandingDebt, walkInSelected,
    setCustomer, setWalkIn, clearCustomer,
  } = useCartStore()

  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState("")
  const [results, setResults] = useState<Customer[]>([])
  const [isLoading, setIsLoading] = useState(false)

  useEffect(() => {
    if (!open) return
    const timer = setTimeout(async () => {
      setIsLoading(true)
      try {
        const res = await fetch(`/api/customers?search=${encodeURIComponent(search)}&isActive=true&limit=10`)
        const json = await res.json()
        setResults(json.data ?? [])
      } catch {
        setResults([])
      } finally {
        setIsLoading(false)
      }
    }, 250)
    return () => clearTimeout(timer)
  }, [search, open])

  async function handleSelect(customer: Customer) {
    let hasDebt = false
    let outstanding = 0
    try {
      const res = await fetch(`/api/customers/${customer.id}/debts`)
      const json = await res.json()
      outstanding = json.data?.totalOutstanding ?? 0
      hasDebt = outstanding > 0
    } catch {}
    setCustomer(customer.id, customer.name, hasDebt, outstanding)
    setSearch("")
    setOpen(false)
  }

  function handleClear() {
    clearCustomer()
    setSearch("")
    setResults([])
    setOpen(true)
  }

  // Customer sudah dipilih
  if (customerId || walkInSelected) {
    return (
      <div className="space-y-2">
        <div className="flex items-center gap-3 rounded-lg border bg-muted/30 px-3 py-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 shrink-0">
            <User className="h-4 w-4 text-primary" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold truncate">{customerName}</p>
            <p className="text-xs text-muted-foreground">
              {walkInSelected ? "Pelanggan umum (Walk-in)" : "Customer terdaftar"}
            </p>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            className="shrink-0 text-muted-foreground hover:text-foreground"
            onClick={handleClear}
            aria-label="Ganti customer"
          >
            <X className="h-3.5 w-3.5" />
          </Button>
        </div>

        {customerHasDebt && (
          <Alert className="border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/20 dark:text-amber-400">
            <AlertCircle className="text-amber-600 dark:text-amber-400" />
            <AlertTitle className="text-xs font-semibold">Ada hutang outstanding</AlertTitle>
            <AlertDescription className="text-xs text-amber-700 dark:text-amber-300">
              <CurrencyDisplay
                amount={customerOutstandingDebt}
                className="text-xs font-bold text-amber-700 dark:text-amber-300"
              />
            </AlertDescription>
          </Alert>
        )}
      </div>
    )
  }

  return (
    <div className="space-y-2">
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant="outline"
            role="combobox"
            aria-expanded={open}
            className="w-full justify-between font-normal text-muted-foreground"
          >
            <span>Cari customer...</span>
            <ChevronsUpDown className="h-4 w-4 opacity-50 shrink-0" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-(--radix-popover-trigger-width) p-0" align="start">
          <Command shouldFilter={false}>
            <CommandInput
              value={search}
              onValueChange={setSearch}
              placeholder="Ketik nama atau nomor HP..."
            />
            <CommandList>
              {isLoading ? (
                <div className="flex items-center justify-center gap-2 py-6 text-xs text-muted-foreground">
                  <Spinner className="size-3.5" />
                  Mencari customer...
                </div>
              ) : (
                <>
                  <CommandEmpty>Tidak ada customer ditemukan.</CommandEmpty>
                  <CommandGroup>
                    {results.map((c) => (
                      <CommandItem
                        key={c.id}
                        value={c.id}
                        onSelect={() => handleSelect(c)}
                        className="flex items-center gap-2 py-2"
                      >
                        <div className="flex h-6 w-6 items-center justify-center rounded-full bg-primary/10 shrink-0">
                          <User className="h-3.5 w-3.5 text-primary" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-medium truncate">{c.name}</p>
                          {c.phone && <p className="text-xs text-muted-foreground">{c.phone}</p>}
                        </div>
                        {c.totalOutstanding > 0 && (
                          <div className="text-right shrink-0">
                            <p className="text-[10px] text-amber-600 font-medium">Hutang</p>
                            <CurrencyDisplay amount={c.totalOutstanding} className="text-xs text-amber-600" />
                          </div>
                        )}
                      </CommandItem>
                    ))}
                  </CommandGroup>
                </>
              )}
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>

      <Button
        type="button"
        variant="outline"
        size="sm"
        className="w-full"
        onClick={() => setWalkIn()}
      >
        <User className="h-3.5 w-3.5" />
        Pilih Pelanggan Walk-in
      </Button>

      <p className="text-xs text-muted-foreground">
        Pilih customer terdaftar atau Walk-in untuk melanjutkan.
      </p>
    </div>
  )
}
