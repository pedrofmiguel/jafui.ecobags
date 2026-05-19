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
  const [orderId, setOrderId] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setLoading(true)

    const form = e.currentTarget
    const data = new FormData(form)

    const customer = {
      name: `${data.get('firstName')} ${data.get('lastName')}`.trim(),
      email: data.get('email') as string,
      phone: (data.get('phone') as string) || undefined,
      address: data.get('address') as string,
      city: data.get('city') as string,
      postal_code: data.get('postal_code') as string,
      notes: (data.get('notes') as string) || undefined,
    }

    const orderItems = items.map((item) => ({
      product_id: item.product_id,
      variant_id: item.variant?.id,
      quantity: item.quantity,
    }))

    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ customer, items: orderItems }),
      })

      const json = await res.json()

      if (!res.ok) {
        toast.error(json.error ?? 'Something went wrong. Please try again.')
        setLoading(false)
        return
      }

      clearCart()
      setOrderId(json.orderId)
      setSubmitted(true)
    } catch {
      toast.error('Network error. Please try again.')
      setLoading(false)
    }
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
          Order Received
        </h1>
        {orderId && (
          <p className="text-[11px] tracking-widest uppercase text-[#A89880] mb-4">
            Order #{orderId.slice(0, 8).toUpperCase()}
          </p>
        )}
        <p className="text-sm text-[#8C7D67] mb-8">
          We received your order and will review it shortly. You will receive an email confirmation with next steps.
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
              <Input name="firstName" required className="rounded-none bg-[#D5C5B0] border-[#A89880] focus:border-ink text-ink placeholder:text-[#A89880] text-sm h-10" />
            </div>
            <div className="space-y-1.5">
              <Label className="text-[10px] tracking-widest uppercase text-[#8C7D67]">Last Name</Label>
              <Input name="lastName" required className="rounded-none bg-[#D5C5B0] border-[#A89880] focus:border-ink text-ink placeholder:text-[#A89880] text-sm h-10" />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label className="text-[10px] tracking-widest uppercase text-[#8C7D67]">Email</Label>
            <Input name="email" required type="email" className="rounded-none bg-[#D5C5B0] border-[#A89880] focus:border-ink text-ink text-sm h-10" />
          </div>
          <div className="space-y-1.5">
            <Label className="text-[10px] tracking-widest uppercase text-[#8C7D67]">Phone (optional)</Label>
            <Input name="phone" type="tel" className="rounded-none bg-[#D5C5B0] border-[#A89880] focus:border-ink text-ink text-sm h-10" />
          </div>
          <div className="space-y-1.5">
            <Label className="text-[10px] tracking-widest uppercase text-[#8C7D67]">Address</Label>
            <Input name="address" required className="rounded-none bg-[#D5C5B0] border-[#A89880] focus:border-ink text-ink text-sm h-10" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label className="text-[10px] tracking-widest uppercase text-[#8C7D67]">City</Label>
              <Input name="city" required className="rounded-none bg-[#D5C5B0] border-[#A89880] focus:border-ink text-ink text-sm h-10" />
            </div>
            <div className="space-y-1.5">
              <Label className="text-[10px] tracking-widest uppercase text-[#8C7D67]">Postal Code</Label>
              <Input name="postal_code" required className="rounded-none bg-[#D5C5B0] border-[#A89880] focus:border-ink text-ink text-sm h-10" />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label className="text-[10px] tracking-widest uppercase text-[#8C7D67]">Notes (optional)</Label>
            <Textarea name="notes" className="rounded-none bg-[#D5C5B0] border-[#A89880] focus:border-ink text-ink text-sm resize-none" rows={3} />
          </div>

          <p className="text-[10px] text-[#A89880] leading-relaxed">
            Payment is arranged after we review and approve your order. You will receive an email with payment details.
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
