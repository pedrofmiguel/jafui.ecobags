'use client'

import { useState } from 'react'
import { useCartStore } from '@/lib/stores/cart'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { Textarea } from '@/components/ui/textarea'
import Image from 'next/image'
import Link from 'next/link'
import { toast } from 'sonner'

export default function CheckoutPage() {
  const { items, totalPrice, clearCart } = useCartStore()
  const [submitted, setSubmitted] = useState(false)
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setLoading(true)
    await new Promise((r) => setTimeout(r, 800))
    setLoading(false)
    setSubmitted(true)
    clearCart()
    toast.success('Order placed! We will be in touch.')
  }

  if (items.length === 0 && !submitted) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-24 text-center">
        <h1 className="text-3xl font-light tracking-[0.15em] uppercase text-ink mb-6">Checkout</h1>
        <p className="text-sm text-[#8C7D67] mb-8">Your bag is empty.</p>
        <Link href="/">
          <Button className="bg-ink text-[#F7F3EE] hover:bg-[#8C7D67] tracking-widest uppercase text-xs font-light rounded-none h-11 px-8">
            Shop Now
          </Button>
        </Link>
      </div>
    )
  }

  if (submitted) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-24 text-center">
        <p className="text-[10px] tracking-[0.4em] uppercase text-[#8C7D67] mb-2">Thank you</p>
        <h1 className="text-3xl font-light tracking-[0.15em] uppercase text-ink mb-4">
          Order Placed
        </h1>
        <p className="text-sm text-[#8C7D67] mb-8">
          We received your order and will get back to you shortly to arrange payment and delivery.
        </p>
        <Link href="/">
          <Button className="bg-ink text-[#F7F3EE] hover:bg-[#8C7D67] tracking-widest uppercase text-xs font-light rounded-none h-11 px-8">
            Continue Shopping
          </Button>
        </Link>
      </div>
    )
  }

  return (
    <div className="max-w-5xl mx-auto px-4 py-16">
      <div className="mb-10">
        <p className="text-[10px] tracking-[0.4em] uppercase text-[#8C7D67] mb-1">Almost there</p>
        <h1 className="text-3xl font-light tracking-[0.15em] uppercase text-ink">Checkout</h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_380px] gap-12">
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label className="text-[10px] tracking-widest uppercase text-[#8C7D67]">First Name</Label>
              <Input required className="rounded-none bg-[#D5C5B0] border-[#A89880] focus:border-ink text-ink placeholder:text-[#A89880] text-sm h-10" />
            </div>
            <div className="space-y-1.5">
              <Label className="text-[10px] tracking-widest uppercase text-[#8C7D67]">Last Name</Label>
              <Input required className="rounded-none bg-[#D5C5B0] border-[#A89880] focus:border-ink text-ink placeholder:text-[#A89880] text-sm h-10" />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label className="text-[10px] tracking-widest uppercase text-[#8C7D67]">Email</Label>
            <Input required type="email" className="rounded-none bg-[#D5C5B0] border-[#A89880] focus:border-ink text-ink text-sm h-10" />
          </div>
          <div className="space-y-1.5">
            <Label className="text-[10px] tracking-widest uppercase text-[#8C7D67]">Phone (optional)</Label>
            <Input type="tel" className="rounded-none bg-[#D5C5B0] border-[#A89880] focus:border-ink text-ink text-sm h-10" />
          </div>
          <div className="space-y-1.5">
            <Label className="text-[10px] tracking-widest uppercase text-[#8C7D67]">Address</Label>
            <Input required className="rounded-none bg-[#D5C5B0] border-[#A89880] focus:border-ink text-ink text-sm h-10" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label className="text-[10px] tracking-widest uppercase text-[#8C7D67]">City</Label>
              <Input required className="rounded-none bg-[#D5C5B0] border-[#A89880] focus:border-ink text-ink text-sm h-10" />
            </div>
            <div className="space-y-1.5">
              <Label className="text-[10px] tracking-widest uppercase text-[#8C7D67]">Postal Code</Label>
              <Input required className="rounded-none bg-[#D5C5B0] border-[#A89880] focus:border-ink text-ink text-sm h-10" />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label className="text-[10px] tracking-widest uppercase text-[#8C7D67]">Notes (optional)</Label>
            <Textarea className="rounded-none bg-[#D5C5B0] border-[#A89880] focus:border-ink text-ink text-sm resize-none" rows={3} />
          </div>

          <p className="text-[10px] text-[#A89880] leading-relaxed">
            Payment will be arranged after we confirm your order. We will contact you via email.
          </p>

          <Button
            type="submit"
            disabled={loading}
            className="w-full bg-ink text-[#F7F3EE] hover:bg-[#8C7D67] tracking-widest uppercase text-xs font-light rounded-none h-12"
          >
            {loading ? 'Placing Order...' : 'Place Order'}
          </Button>
        </form>

        {/* Order summary */}
        <div className="bg-[#EDE5D8] p-6 h-fit">
          <p className="text-[10px] tracking-widest uppercase text-[#8C7D67] mb-4">Order Summary</p>
          <div className="space-y-4">
            {items.map((item) => {
              const key = item.variant?.id ?? item.product_id
              return (
                <div key={key} className="flex gap-3">
                  <div className="relative w-14 h-16 bg-[#D5C5B0] flex-shrink-0 overflow-hidden">
                    {item.image && (
                      <Image src={item.image} alt={item.name} fill className="object-cover" />
                    )}
                  </div>
                  <div className="flex-1">
                    <p className="text-xs text-ink truncate">{item.name}</p>
                    {item.variant && (
                      <p className="text-[10px] text-[#8C7D67]">{item.variant.value}</p>
                    )}
                    <p className="text-xs text-[#8C7D67] mt-0.5">×{item.quantity}</p>
                  </div>
                  <p className="text-xs text-ink">€{(item.price * item.quantity).toFixed(2)}</p>
                </div>
              )
            })}
          </div>
          <Separator className="my-4 bg-[#A89880]/40" />
          <div className="flex justify-between text-sm font-medium text-ink">
            <span>Total</span>
            <span>€{totalPrice().toFixed(2)}</span>
          </div>
        </div>
      </div>
    </div>
  )
}
