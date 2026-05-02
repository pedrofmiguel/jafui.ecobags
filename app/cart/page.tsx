'use client'

import { useCartStore } from '@/lib/stores/cart'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { Minus, Plus, Trash2 } from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'

export default function CartPage() {
  const { items, removeItem, updateQuantity, totalPrice } = useCartStore()

  if (items.length === 0) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-24 text-center">
        <p className="text-[10px] tracking-[0.4em] uppercase text-[#8C7D67] mb-2">Empty</p>
        <h1 className="text-3xl font-light tracking-[0.15em] uppercase text-ink mb-6">Your Bag</h1>
        <p className="text-sm text-[#8C7D67] mb-8">Nothing in here yet.</p>
        <Link href="/">
          <Button className="bg-ink text-[#F7F3EE] hover:bg-[#8C7D67] tracking-widest uppercase text-xs font-light rounded-none h-11 px-8">
            Continue Shopping
          </Button>
        </Link>
      </div>
    )
  }

  return (
    <div className="max-w-3xl mx-auto px-4 py-16">
      <div className="mb-10">
        <p className="text-[10px] tracking-[0.4em] uppercase text-[#8C7D67] mb-1">Review</p>
        <h1 className="text-3xl font-light tracking-[0.15em] uppercase text-ink">Your Bag</h1>
      </div>

      <div className="space-y-6">
        {items.map((item) => {
          const key = item.variant?.id ?? item.product_id
          return (
            <div key={key}>
              <div className="flex gap-5">
                <Link href={`/products/${item.slug}`} className="relative w-24 h-28 bg-[#D5C5B0] flex-shrink-0 overflow-hidden">
                  {item.image && (
                    <Image src={item.image} alt={item.name} fill className="object-cover" />
                  )}
                </Link>
                <div className="flex-1">
                  <div className="flex justify-between">
                    <div>
                      <p className="text-xs tracking-widest uppercase font-medium text-ink">{item.name}</p>
                      {item.variant && (
                        <p className="text-xs text-[#8C7D67] mt-0.5">
                          {item.variant.label}: {item.variant.value}
                        </p>
                      )}
                    </div>
                    <p className="text-sm text-ink">€{(item.price * item.quantity).toFixed(2)}</p>
                  </div>
                  <div className="flex items-center gap-3 mt-4">
                    <button
                      onClick={() => updateQuantity(item.product_id, item.quantity - 1, item.variant?.id)}
                      className="w-7 h-7 flex items-center justify-center border border-[#A89880] hover:border-ink transition-colors"
                    >
                      <Minus size={12} />
                    </button>
                    <span className="text-sm w-6 text-center">{item.quantity}</span>
                    <button
                      onClick={() => updateQuantity(item.product_id, item.quantity + 1, item.variant?.id)}
                      className="w-7 h-7 flex items-center justify-center border border-[#A89880] hover:border-ink transition-colors"
                    >
                      <Plus size={12} />
                    </button>
                    <button
                      onClick={() => removeItem(item.product_id, item.variant?.id)}
                      className="ml-auto text-[#8C7D67] hover:text-ink transition-colors"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              </div>
              <Separator className="mt-6 bg-[#A89880]/30" />
            </div>
          )
        })}
      </div>

      <div className="mt-8 flex flex-col items-end gap-4">
        <div className="flex justify-between w-full sm:w-72 text-sm font-medium text-ink">
          <span className="tracking-wide">Total</span>
          <span>€{totalPrice().toFixed(2)}</span>
        </div>
        <Link href="/checkout">
          <Button className="bg-ink text-[#F7F3EE] hover:bg-[#8C7D67] tracking-widest uppercase text-xs font-light rounded-none h-12 px-10">
            Proceed to Checkout
          </Button>
        </Link>
      </div>
    </div>
  )
}
