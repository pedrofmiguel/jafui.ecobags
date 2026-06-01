'use client'

import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { useCartStore } from '@/lib/stores/cart'
import { Minus, Plus, Trash2 } from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'

interface CartDrawerProps {
  open: boolean
  onClose: () => void
}

export function CartDrawer({ open, onClose }: CartDrawerProps) {
  const { items, removeItem, updateQuantity, totalPrice } = useCartStore()

  return (
    <Sheet open={open} onOpenChange={(v) => !v && onClose()}>
      <SheetContent className="flex flex-col w-full sm:max-w-md bg-[#EDE5D8] border-l border-[#A89880]">
        <SheetHeader>
          <SheetTitle className="text-ink font-light tracking-widest uppercase text-sm">
            O Teu Saco ({items.length})
          </SheetTitle>
        </SheetHeader>

        <Separator className="bg-[#A89880]/40" />

        {items.length === 0 ? (
          <div className="flex-1 flex items-center justify-center">
            <p className="text-[#8C7D67] text-sm tracking-wide">O teu saco está vazio</p>
          </div>
        ) : (
          <>
            <div className="flex-1 overflow-y-auto space-y-4 py-2">
              {items.map((item) => {
                const key = item.variant?.id ?? item.product_id
                return (
                  <div key={key} className="flex gap-3">
                    <div className="relative w-20 h-20 rounded-md overflow-hidden flex-shrink-0 bg-[#D5C5B0]">
                      {item.image && (
                        <Image src={item.image} alt={item.name} fill className="object-cover" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-ink text-sm truncate">{item.name}</p>
                      {item.variant && (
                        <p className="text-xs text-[#8C7D67] mt-0.5">
                          {item.variant.label}: {item.variant.value}
                        </p>
                      )}
                      <p className="text-sm text-ink mt-1">€{(item.price * item.quantity).toFixed(2)}</p>
                      <div className="flex items-center gap-2 mt-2">
                        <button
                          onClick={() => updateQuantity(item.product_id, item.quantity - 1, item.variant?.id)}
                          className="w-6 h-6 flex items-center justify-center rounded border border-[#A89880] text-ink hover:bg-[#D5C5B0] transition-colors"
                        >
                          <Minus size={12} />
                        </button>
                        <span className="text-sm w-5 text-center">{item.quantity}</span>
                        <button
                          onClick={() => updateQuantity(item.product_id, item.quantity + 1, item.variant?.id)}
                          className="w-6 h-6 flex items-center justify-center rounded border border-[#A89880] text-ink hover:bg-[#D5C5B0] transition-colors"
                        >
                          <Plus size={12} />
                        </button>
                        <button
                          onClick={() => removeItem(item.product_id, item.variant?.id)}
                          className="ml-auto text-[#8C7D67] hover:text-ink transition-colors"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>

            <Separator className="bg-[#A89880]/40" />

            <div className="pt-2 space-y-3">
              <div className="flex justify-between text-sm font-medium text-ink">
                <span className="tracking-wide">Total</span>
                <span>€{totalPrice().toFixed(2)}</span>
              </div>
              <Link href="/checkout" onClick={onClose}>
                <Button className="w-full bg-ink text-[#F7F3EE] hover:bg-[#8C7D67] tracking-widest uppercase text-xs font-light rounded-none h-11">
                  Finalizar Compra
                </Button>
              </Link>
              <Link href="/cart" onClick={onClose}>
                <Button variant="outline" className="w-full border-ink text-ink hover:bg-[#D5C5B0] tracking-widest uppercase text-xs font-light rounded-none h-11 mt-1">
                  Ver Saco
                </Button>
              </Link>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  )
}
