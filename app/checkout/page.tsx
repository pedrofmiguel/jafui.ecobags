'use client'

import { useState, useEffect } from 'react'
import { useCartStore } from '@/lib/stores/cart'
import { createClient } from '@/lib/supabase/client'
import { estimateShipping, toWeighedItems, formatWeight, DEFAULT_PACKAGING_WEIGHT_G } from '@/lib/shipping'
import { useT } from '@/components/i18n/I18nProvider'
import { interpolate } from '@/lib/i18n/dictionaries'
import type { ShippingRate } from '@/types'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { Textarea } from '@/components/ui/textarea'
import Image from 'next/image'
import Link from 'next/link'
import { toast } from 'sonner'

type ShippingMethod = 'mail' | 'pickup'

export default function CheckoutPage() {
  const { items, totalPrice, clearCart } = useCartStore()
  const { t } = useT()
  const [submitted, setSubmitted] = useState(false)
  const [orderId, setOrderId] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [shippingMethod, setShippingMethod] = useState<ShippingMethod | null>(null)

  const [couponInput, setCouponInput] = useState('')
  const [appliedCoupon, setAppliedCoupon] = useState<{ code: string; discount: number } | null>(null)
  const [couponMsg, setCouponMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const [couponLoading, setCouponLoading] = useState(false)

  const [rates, setRates] = useState<ShippingRate[]>([])
  const [packagingWeight, setPackagingWeight] = useState(DEFAULT_PACKAGING_WEIGHT_G)
  const [dbWeights, setDbWeights] = useState<Record<string, number>>({})

  const productIdKey = [...new Set(items.map((i) => i.product_id))].sort().join(',')

  useEffect(() => {
    const supabase = createClient()
    const productIds = productIdKey ? productIdKey.split(',') : []

    Promise.all([
      supabase.from('shipping_rates').select('*').order('max_weight_g'),
      supabase.from('site_settings').select('shipping_packaging_weight_g').eq('id', 1).single(),
      productIds.length > 0
        ? supabase
            .from('products')
            .select(
              'id, category:product_categories(weight_g), product_variants(id, category:product_categories(weight_g))'
            )
            .in('id', productIds)
        : Promise.resolve({ data: [] }),
    ]).then(([ratesRes, settingsRes, productsRes]) => {
      if (ratesRes.data) setRates(ratesRes.data as ShippingRate[])

      const pkg = settingsRes.data?.shipping_packaging_weight_g
      if (typeof pkg === 'number') setPackagingWeight(pkg)

      // Keyed by variant id where the variant carries its own type, and by
      // product id as the fallback for items bought without a variant.
      const weights: Record<string, number> = {}
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const weightOf = (row: any) => {
        const c = Array.isArray(row?.category) ? row.category[0] : row?.category
        return c?.weight_g ? Number(c.weight_g) : undefined
      }
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      for (const p of (productsRes.data ?? []) as any[]) {
        const productWeight = weightOf(p)
        if (productWeight) weights[p.id] = productWeight
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        for (const v of (p.product_variants ?? []) as any[]) {
          const variantWeight = weightOf(v)
          if (variantWeight) weights[v.id] = variantWeight
        }
      }
      setDbWeights(weights)
    })
  }, [productIdKey])

  // The database is the source of truth; the cart snapshot is only a fallback
  // for items added before this lookup resolves or if the fetch fails.
  const estimate = estimateShipping(
    toWeighedItems(items).map((item, i) => ({
      ...item,
      weight_g:
        (items[i].variant?.id ? dbWeights[items[i].variant!.id] : undefined) ??
        dbWeights[items[i].product_id] ??
        item.weight_g,
    })),
    rates,
    packagingWeight
  )

  // Pickup is always free; mail uses the weight estimate (admin confirms on approval).
  const shippingFee = shippingMethod === 'pickup' ? 0 : estimate.price
  const discount = appliedCoupon?.discount ?? 0
  const grandTotal = Math.max(0, totalPrice() - discount) + (shippingFee ?? 0)

  async function applyCoupon() {
    const code = couponInput.trim()
    if (!code) return

    setCouponLoading(true)
    try {
      const res = await fetch('/api/coupons/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code, subtotal: totalPrice() }),
      })
      const json = await res.json()

      if (json.valid) {
        setAppliedCoupon({ code: code.toUpperCase(), discount: json.discount })
        setCouponMsg({ ok: true, text: json.message })
      } else {
        setAppliedCoupon(null)
        setCouponMsg({ ok: false, text: json.message })
      }
    } catch {
      setCouponMsg({ ok: false, text: t.checkout.couponError })
    }
    setCouponLoading(false)
  }

  function removeCoupon() {
    setAppliedCoupon(null)
    setCouponInput('')
    setCouponMsg(null)
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()

    if (!shippingMethod) {
      toast.error(t.checkout.selectShipping)
      return
    }

    setLoading(true)
    const form = e.currentTarget
    const data = new FormData(form)

    const shippingNote = shippingMethod === 'pickup'
      ? 'Método de envio: Entrega em Mãos (Porto)'
      : 'Método de envio: Envio por Correio'

    const userNotes = (data.get('notes') as string) || ''
    const combinedNotes = [shippingNote, userNotes].filter(Boolean).join('\n\n')

    const customer = {
      name: `${data.get('firstName')} ${data.get('lastName')}`.trim(),
      email: data.get('email') as string,
      phone: (data.get('phone') as string) || undefined,
      address: shippingMethod === 'mail' ? (data.get('address') as string) : '-',
      city: shippingMethod === 'mail' ? (data.get('city') as string) : '-',
      postal_code: shippingMethod === 'mail' ? (data.get('postal_code') as string) : '-',
      notes: combinedNotes,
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
        body: JSON.stringify({
          customer,
          items: orderItems,
          shippingMethod,
          couponCode: appliedCoupon?.code,
        }),
      })

      const json = await res.json()

      if (!res.ok) {
        toast.error(json.error ?? t.checkout.genericError)
        setLoading(false)
        return
      }

      clearCart()
      setOrderId(json.orderId)
      setSubmitted(true)
    } catch {
      toast.error(t.checkout.connectionError)
      setLoading(false)
    }
  }

  if (items.length === 0 && !submitted) {
    return (
      <div className="bg-[#F0E8D8] min-h-screen flex items-center justify-center">
        <div className="max-w-2xl mx-auto px-4 py-24 text-center">
          <h1 className="text-3xl font-black tracking-[0.15em] uppercase text-[#0D0D0D] mb-6">{t.checkout.emptyTitle}</h1>
          <p className="text-sm text-[#8C7D67] mb-8">{t.checkout.emptyBody}</p>
          <Link href="/products">
            <Button className="bg-[#0D0D0D] text-[#F0E8D8] hover:bg-[#8C7D67] tracking-widest uppercase text-xs font-light rounded-none h-11 px-8">
              {t.checkout.shopNow}
            </Button>
          </Link>
        </div>
      </div>
    )
  }

  if (submitted) {
    return (
      <div className="bg-[#F0E8D8] min-h-screen flex items-center justify-center">
        <div className="max-w-2xl mx-auto px-4 py-24 text-center">
          <p className="text-[10px] tracking-[0.4em] uppercase text-[#8C7D67] mb-2">{t.checkout.thanks}</p>
          <h1 className="text-3xl font-black tracking-[0.15em] uppercase text-[#0D0D0D] mb-4">
            {t.checkout.received}
          </h1>
          {orderId && (
            <p className="text-[11px] tracking-widest uppercase text-[#A89880] mb-4">
              {t.checkout.reference} #{orderId.slice(0, 8).toUpperCase()}
            </p>
          )}
          <p className="text-sm text-[#8C7D67] leading-relaxed mb-8">
            {t.checkout.receivedBody}<br />
            {t.checkout.receivedBodySecond}
          </p>
          <Link href="/products">
            <Button className="bg-[#0D0D0D] text-[#F0E8D8] hover:bg-[#8C7D67] tracking-widest uppercase text-xs font-light rounded-none h-11 px-8">
              {t.checkout.keepShopping}
            </Button>
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="bg-[#F0E8D8] min-h-screen">
      <div className="max-w-5xl mx-auto px-4 py-16">

        <div className="mb-10">
          <p className="text-[10px] tracking-[0.4em] uppercase text-[#8C7D67] mb-1">{t.checkout.eyebrow}</p>
          <h1 className="text-3xl font-black tracking-[0.12em] uppercase text-[#0D0D0D]">{t.checkout.title}</h1>
          <p className="text-sm text-[#8C7D67] mt-2">{t.checkout.subtitle}</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[1fr_360px] gap-12">

          {/* ── Form ── */}
          <form onSubmit={handleSubmit} className="space-y-6">

            {/* Contact */}
            <div>
              <p className="text-[10px] tracking-[0.4em] uppercase text-[#0D0D0D] font-bold mb-4">{t.checkout.contactDetails}</p>
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label className="text-xs tracking-widest uppercase text-[#8C7D67]">{t.checkout.firstName} *</Label>
                    <Input name="firstName" required className="rounded-none bg-white border-[#D4C4A8] focus:border-[#0D0D0D] text-[#0D0D0D] text-sm h-11" />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs tracking-widest uppercase text-[#8C7D67]">{t.checkout.lastName} *</Label>
                    <Input name="lastName" required className="rounded-none bg-white border-[#D4C4A8] focus:border-[#0D0D0D] text-[#0D0D0D] text-sm h-11" />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs tracking-widest uppercase text-[#8C7D67]">{t.checkout.email} *</Label>
                  <Input name="email" required type="email" className="rounded-none bg-white border-[#D4C4A8] focus:border-[#0D0D0D] text-[#0D0D0D] text-sm h-11" />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs tracking-widest uppercase text-[#8C7D67]">{t.checkout.phone} <span className="normal-case tracking-normal">{t.checkout.optional}</span></Label>
                  <Input name="phone" type="tel" className="rounded-none bg-white border-[#D4C4A8] focus:border-[#0D0D0D] text-[#0D0D0D] text-sm h-11" />
                </div>
              </div>
            </div>

            <Separator className="bg-[#D4C4A8]" />

            {/* Shipping method */}
            <div>
              <p className="text-[10px] tracking-[0.4em] uppercase text-[#0D0D0D] font-bold mb-4">{t.checkout.shippingMethod} *</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {([
                  {
                    value: 'mail' as const,
                    label: t.checkout.mailLabel,
                    desc: t.checkout.mailDesc,
                    price:
                      estimate.price != null
                        ? `€${estimate.price.toFixed(2)}`
                        : t.checkout.toBeCalculated,
                  },
                  {
                    value: 'pickup' as const,
                    label: t.checkout.pickupLabel,
                    desc: t.checkout.pickupDesc,
                    price: t.checkout.free,
                  },
                ] as const).map(({ value, label, desc, price }) => (
                  <button
                    type="button"
                    key={value}
                    onClick={() => setShippingMethod(value)}
                    className={`p-4 text-left border-2 transition-colors duration-200 ${
                      shippingMethod === value
                        ? 'border-[#0D0D0D] bg-[#0D0D0D]'
                        : 'border-[#D4C4A8] bg-white hover:border-[#0D0D0D]/40'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2 mb-1">
                      <p className={`text-xs font-black tracking-widest uppercase ${shippingMethod === value ? 'text-[#F0E8D8]' : 'text-[#0D0D0D]'}`}>
                        {label}
                      </p>
                      <p className={`text-xs font-bold flex-shrink-0 ${shippingMethod === value ? 'text-[#D4C4A8]' : 'text-[#0D0D0D]'}`}>
                        {price}
                      </p>
                    </div>
                    <p className={`text-[11px] leading-snug ${shippingMethod === value ? 'text-[#D4C4A8]' : 'text-[#8C7D67]'}`}>
                      {desc}
                    </p>
                  </button>
                ))}
              </div>

              {/* Mail estimate note */}
              {shippingMethod === 'mail' && (
                <div className="mt-3 p-4 bg-[#EDE5D8] border border-[#D4C4A8]">
                  {estimate.overweight ? (
                    <p className="text-xs text-[#0D0D0D] leading-relaxed">
                      <strong>{t.checkout.overweightTitle}</strong> {t.checkout.overweightNote}
                    </p>
                  ) : (
                    <p className="text-xs text-[#0D0D0D] leading-relaxed">
                      <strong>{t.checkout.estimateTitle}</strong>{' '}
                      {interpolate(t.checkout.estimateNote, {
                        weight: formatWeight(estimate.weightG),
                      })}
                    </p>
                  )}
                </div>
              )}

              {/* Pickup note */}
              {shippingMethod === 'pickup' && (
                <div className="mt-3 p-4 bg-[#EDE5D8] border border-[#D4C4A8]">
                  <p className="text-xs text-[#0D0D0D] leading-relaxed">
                    <strong>{t.checkout.pickupNoteTitle}</strong> {t.checkout.pickupNote}
                  </p>
                </div>
              )}
            </div>

            {/* Address — only for mail */}
            {shippingMethod === 'mail' && (
              <>
                <Separator className="bg-[#D4C4A8]" />
                <div>
                  <p className="text-[10px] tracking-[0.4em] uppercase text-[#0D0D0D] font-bold mb-4">{t.checkout.address}</p>
                  <div className="space-y-4">
                    <div className="space-y-1.5">
                      <Label className="text-xs tracking-widest uppercase text-[#8C7D67]">{t.checkout.addressLine} *</Label>
                      <Input name="address" required className="rounded-none bg-white border-[#D4C4A8] focus:border-[#0D0D0D] text-[#0D0D0D] text-sm h-11" />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <Label className="text-xs tracking-widest uppercase text-[#8C7D67]">{t.checkout.city} *</Label>
                        <Input name="city" required className="rounded-none bg-white border-[#D4C4A8] focus:border-[#0D0D0D] text-[#0D0D0D] text-sm h-11" />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs tracking-widest uppercase text-[#8C7D67]">{t.checkout.postalCode} *</Label>
                        <Input name="postal_code" required className="rounded-none bg-white border-[#D4C4A8] focus:border-[#0D0D0D] text-[#0D0D0D] text-sm h-11" />
                      </div>
                    </div>
                  </div>
                </div>
              </>
            )}

            <Separator className="bg-[#D4C4A8]" />

            {/* Notes */}
            <div className="space-y-1.5">
              <Label className="text-xs tracking-widest uppercase text-[#8C7D67]">{t.checkout.notes} <span className="normal-case tracking-normal">{t.checkout.optional}</span></Label>
              <Textarea name="notes" className="rounded-none bg-white border-[#D4C4A8] focus:border-[#0D0D0D] text-[#0D0D0D] text-sm resize-none" rows={3} placeholder={t.checkout.notesPlaceholder} />
            </div>

            {/* Payment notice — prominent callout */}
            <div className="bg-[#0D0D0D] p-5 flex gap-4">
              <div className="w-px bg-[#D4C4A8] flex-shrink-0" />
              <div>
                <p className="text-[10px] tracking-[0.4em] uppercase text-[#D4C4A8] mb-2">{t.checkout.paymentTitle}</p>
                <p className="text-sm text-[#F0E8D8] leading-relaxed">
                  {t.checkout.paymentNote}
                </p>
              </div>
            </div>

            <Button
              type="submit"
              disabled={loading || !shippingMethod}
              className="w-full bg-[#0D0D0D] text-[#F0E8D8] hover:bg-[#8C7D67] disabled:opacity-40 tracking-widest uppercase text-xs font-bold rounded-none h-12"
            >
              {loading ? t.checkout.submitting : t.checkout.submit}
            </Button>
          </form>

          {/* ── Order summary ── */}
          <div className="h-fit">
            <div className="bg-[#EDE5D8] p-6 border border-[#D4C4A8]">
              <p className="text-[10px] tracking-[0.4em] uppercase text-[#8C7D67] mb-5">{t.checkout.orderSummary}</p>
              <div className="space-y-4">
                {items.map((item) => {
                  const key = item.variant?.id ?? item.product_id
                  return (
                    <div key={key} className="flex gap-3">
                      <div className="relative w-16 h-20 bg-[#D5C5B0] flex-shrink-0 overflow-hidden">
                        {item.image && (
                          <Image src={item.image} alt={item.name} fill className="object-cover" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm text-[#0D0D0D] font-medium truncate">{item.name}</p>
                        {item.variant && (
                          <p className="text-[11px] text-[#8C7D67] mt-0.5">{item.variant.label}: {item.variant.value}</p>
                        )}
                        <p className="text-[11px] text-[#8C7D67] mt-0.5">×{item.quantity}</p>
                        <p className="text-sm text-[#0D0D0D] mt-1">€{(item.price * item.quantity).toFixed(2)}</p>
                      </div>
                    </div>
                  )
                })}
              </div>
              <Separator className="my-5 bg-[#D4C4A8]" />

              {/* Coupon */}
              <div className="mb-5">
                <p className="text-[10px] tracking-[0.3em] uppercase text-[#8C7D67] mb-2">{t.checkout.coupon}</p>
                {appliedCoupon ? (
                  <div className="flex items-center justify-between gap-2 bg-white border border-[#A89880] px-3 py-2">
                    <span className="text-xs font-bold tracking-widest uppercase text-[#0D0D0D] truncate">
                      {appliedCoupon.code}
                    </span>
                    <button
                      type="button"
                      onClick={removeCoupon}
                      className="text-[10px] tracking-widest uppercase text-[#8C7D67] hover:text-red-600 transition-colors flex-shrink-0"
                    >
                      {t.checkout.couponRemove}
                    </button>
                  </div>
                ) : (
                  <div className="flex gap-2">
                    <input
                      value={couponInput}
                      onChange={(e) => setCouponInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault()
                          applyCoupon()
                        }
                      }}
                      placeholder={t.checkout.couponPlaceholder}
                      className="flex-1 min-w-0 bg-white border border-[#D4C4A8] focus:border-[#0D0D0D] focus:outline-none text-[#0D0D0D] text-sm px-3 h-10 uppercase tracking-wider"
                    />
                    <button
                      type="button"
                      onClick={applyCoupon}
                      disabled={couponLoading || !couponInput.trim()}
                      className="bg-[#0D0D0D] text-[#F0E8D8] text-[10px] tracking-widest uppercase px-4 h-10 hover:bg-[#8C7D67] transition-colors disabled:opacity-40 flex-shrink-0"
                    >
                      {couponLoading ? '...' : t.checkout.couponApply}
                    </button>
                  </div>
                )}
                {couponMsg && (
                  <p className={`text-[11px] mt-1.5 leading-snug ${couponMsg.ok ? 'text-green-700' : 'text-red-600'}`}>
                    {couponMsg.text}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <div className="flex justify-between items-baseline">
                  <span className="text-xs tracking-widest uppercase text-[#8C7D67]">{t.checkout.subtotal}</span>
                  <span className="text-sm text-[#0D0D0D]">€{totalPrice().toFixed(2)}</span>
                </div>
                {discount > 0 && (
                  <div className="flex justify-between items-baseline">
                    <span className="text-xs tracking-widest uppercase text-green-700">{t.checkout.discount}</span>
                    <span className="text-sm text-green-700">−€{discount.toFixed(2)}</span>
                  </div>
                )}
                <div className="flex justify-between items-baseline">
                  <span className="text-xs tracking-widest uppercase text-[#8C7D67]">{t.checkout.shipping}</span>
                  <span className="text-sm text-[#0D0D0D]">
                    {shippingMethod === null
                      ? '—'
                      : shippingFee === 0
                      ? t.checkout.free
                      : shippingFee == null
                      ? t.checkout.toBeCalculated
                      : `€${shippingFee.toFixed(2)}`}
                  </span>
                </div>
                <Separator className="bg-[#D4C4A8]" />
                <div className="flex justify-between items-baseline pt-1">
                  <span className="text-xs tracking-widest uppercase text-[#8C7D67]">{t.checkout.total}</span>
                  <div className="text-right">
                    <span className="text-xl font-black text-[#0D0D0D]">€{grandTotal.toFixed(2)}</span>
                    {shippingMethod === 'mail' && (
                      <p className="text-[10px] text-[#8C7D67] mt-0.5">
                        {estimate.overweight
                          ? t.checkout.shippingPending
                          : t.checkout.shippingEstimated}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>

        </div>
      </div>
    </div>
  )
}
