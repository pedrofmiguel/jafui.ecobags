'use client'

import { useState, useEffect } from 'react'
import { useCartStore } from '@/lib/stores/cart'
import { createClient } from '@/lib/supabase/client'
import { estimateShipping, toWeighedItems, formatWeight, DEFAULT_PACKAGING_WEIGHT_G } from '@/lib/shipping'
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
  const [submitted, setSubmitted] = useState(false)
  const [orderId, setOrderId] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [shippingMethod, setShippingMethod] = useState<ShippingMethod | null>(null)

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
        ? supabase.from('products').select('id, category:product_categories(weight_g)').in('id', productIds)
        : Promise.resolve({ data: [] }),
    ]).then(([ratesRes, settingsRes, productsRes]) => {
      if (ratesRes.data) setRates(ratesRes.data as ShippingRate[])

      const pkg = settingsRes.data?.shipping_packaging_weight_g
      if (typeof pkg === 'number') setPackagingWeight(pkg)

      const weights: Record<string, number> = {}
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      for (const p of (productsRes.data ?? []) as any[]) {
        const category = Array.isArray(p.category) ? p.category[0] : p.category
        if (category?.weight_g) weights[p.id] = Number(category.weight_g)
      }
      setDbWeights(weights)
    })
  }, [productIdKey])

  // The database is the source of truth; the cart snapshot is only a fallback
  // for items added before this lookup resolves or if the fetch fails.
  const estimate = estimateShipping(
    toWeighedItems(items).map((item, i) => ({
      ...item,
      weight_g: dbWeights[items[i].product_id] ?? item.weight_g,
    })),
    rates,
    packagingWeight
  )

  // Pickup is always free; mail uses the weight estimate (admin confirms on approval).
  const shippingFee = shippingMethod === 'pickup' ? 0 : estimate.price
  const grandTotal = totalPrice() + (shippingFee ?? 0)

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()

    if (!shippingMethod) {
      toast.error('Seleciona um método de envio.')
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
        body: JSON.stringify({ customer, items: orderItems, shippingMethod }),
      })

      const json = await res.json()

      if (!res.ok) {
        toast.error(json.error ?? 'Algo correu mal. Tenta novamente.')
        setLoading(false)
        return
      }

      clearCart()
      setOrderId(json.orderId)
      setSubmitted(true)
    } catch {
      toast.error('Erro de ligação. Tenta novamente.')
      setLoading(false)
    }
  }

  if (items.length === 0 && !submitted) {
    return (
      <div className="bg-[#F0E8D8] min-h-screen flex items-center justify-center">
        <div className="max-w-2xl mx-auto px-4 py-24 text-center">
          <h1 className="text-3xl font-black tracking-[0.15em] uppercase text-[#0D0D0D] mb-6">Checkout</h1>
          <p className="text-sm text-[#8C7D67] mb-8">O teu cesto está vazio.</p>
          <Link href="/">
            <Button className="bg-[#0D0D0D] text-[#F0E8D8] hover:bg-[#8C7D67] tracking-widest uppercase text-xs font-light rounded-none h-11 px-8">
              Comprar Agora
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
          <p className="text-[10px] tracking-[0.4em] uppercase text-[#8C7D67] mb-2">Obrigado</p>
          <h1 className="text-3xl font-black tracking-[0.15em] uppercase text-[#0D0D0D] mb-4">
            Pedido Recebido
          </h1>
          {orderId && (
            <p className="text-[11px] tracking-widest uppercase text-[#A89880] mb-4">
              Referência #{orderId.slice(0, 8).toUpperCase()}
            </p>
          )}
          <p className="text-sm text-[#8C7D67] leading-relaxed mb-8">
            Recebemos o teu pedido e iremos analisá-lo em breve.<br />
            Receberás um email de confirmação com os próximos passos.
          </p>
          <Link href="/">
            <Button className="bg-[#0D0D0D] text-[#F0E8D8] hover:bg-[#8C7D67] tracking-widest uppercase text-xs font-light rounded-none h-11 px-8">
              Continuar a Comprar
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
          <p className="text-[10px] tracking-[0.4em] uppercase text-[#8C7D67] mb-1">Quase lá</p>
          <h1 className="text-3xl font-black tracking-[0.12em] uppercase text-[#0D0D0D]">Checkout</h1>
          <p className="text-sm text-[#8C7D67] mt-2">Preenche os teus dados para finalizar o pedido.</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[1fr_360px] gap-12">

          {/* ── Form ── */}
          <form onSubmit={handleSubmit} className="space-y-6">

            {/* Contact */}
            <div>
              <p className="text-[10px] tracking-[0.4em] uppercase text-[#0D0D0D] font-bold mb-4">Dados de Contacto</p>
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label className="text-xs tracking-widest uppercase text-[#8C7D67]">Nome *</Label>
                    <Input name="firstName" required className="rounded-none bg-white border-[#D4C4A8] focus:border-[#0D0D0D] text-[#0D0D0D] text-sm h-11" />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs tracking-widest uppercase text-[#8C7D67]">Apelido *</Label>
                    <Input name="lastName" required className="rounded-none bg-white border-[#D4C4A8] focus:border-[#0D0D0D] text-[#0D0D0D] text-sm h-11" />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs tracking-widest uppercase text-[#8C7D67]">Email *</Label>
                  <Input name="email" required type="email" className="rounded-none bg-white border-[#D4C4A8] focus:border-[#0D0D0D] text-[#0D0D0D] text-sm h-11" />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs tracking-widest uppercase text-[#8C7D67]">Telefone <span className="normal-case tracking-normal">(opcional)</span></Label>
                  <Input name="phone" type="tel" className="rounded-none bg-white border-[#D4C4A8] focus:border-[#0D0D0D] text-[#0D0D0D] text-sm h-11" />
                </div>
              </div>
            </div>

            <Separator className="bg-[#D4C4A8]" />

            {/* Shipping method */}
            <div>
              <p className="text-[10px] tracking-[0.4em] uppercase text-[#0D0D0D] font-bold mb-4">Método de Envio *</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {([
                  {
                    value: 'mail' as const,
                    label: 'Envio por Correio',
                    desc: 'Enviamos para a tua morada',
                    price: estimate.price != null ? `€${estimate.price.toFixed(2)}` : 'A calcular',
                  },
                  {
                    value: 'pickup' as const,
                    label: 'Entrega em Mãos',
                    desc: 'Mercados e feiras — Zona Porto',
                    price: 'Grátis',
                  },
                ] as const).map(({ value, label, desc, price }) => (
                  <button
                    type="button"
                    key={value}
                    onClick={() => setShippingMethod(value)}
                    className={`p-4 text-left border-2 transition-all duration-200 ${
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
                      <strong>Envio a calcular:</strong> A tua encomenda excede o peso das tarifas automáticas. Iremos calcular o custo exacto e enviar-te por email antes do pagamento.
                    </p>
                  ) : (
                    <p className="text-xs text-[#0D0D0D] leading-relaxed">
                      <strong>Estimativa de envio:</strong> Calculada com base no peso total ({formatWeight(estimate.weightG)}, embalagem incluída). O valor final é confirmado por nós antes do pagamento.
                    </p>
                  )}
                </div>
              )}

              {/* Pickup note */}
              {shippingMethod === 'pickup' && (
                <div className="mt-3 p-4 bg-[#EDE5D8] border border-[#D4C4A8]">
                  <p className="text-xs text-[#0D0D0D] leading-relaxed">
                    <strong>Como funciona:</strong> Após confirmarmos o teu pedido, iremos contactar-te para combinar o local e data de entrega num mercado ou feira na zona do Porto.
                  </p>
                </div>
              )}
            </div>

            {/* Address — only for mail */}
            {shippingMethod === 'mail' && (
              <>
                <Separator className="bg-[#D4C4A8]" />
                <div>
                  <p className="text-[10px] tracking-[0.4em] uppercase text-[#0D0D0D] font-bold mb-4">Morada de Entrega</p>
                  <div className="space-y-4">
                    <div className="space-y-1.5">
                      <Label className="text-xs tracking-widest uppercase text-[#8C7D67]">Morada *</Label>
                      <Input name="address" required className="rounded-none bg-white border-[#D4C4A8] focus:border-[#0D0D0D] text-[#0D0D0D] text-sm h-11" />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <Label className="text-xs tracking-widest uppercase text-[#8C7D67]">Cidade *</Label>
                        <Input name="city" required className="rounded-none bg-white border-[#D4C4A8] focus:border-[#0D0D0D] text-[#0D0D0D] text-sm h-11" />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs tracking-widest uppercase text-[#8C7D67]">Código Postal *</Label>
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
              <Label className="text-xs tracking-widest uppercase text-[#8C7D67]">Notas <span className="normal-case tracking-normal">(opcional)</span></Label>
              <Textarea name="notes" className="rounded-none bg-white border-[#D4C4A8] focus:border-[#0D0D0D] text-[#0D0D0D] text-sm resize-none" rows={3} placeholder="Alguma indicação especial sobre a encomenda?" />
            </div>

            {/* Payment notice — prominent callout */}
            <div className="bg-[#0D0D0D] p-5 flex gap-4">
              <div className="w-px bg-[#D4C4A8] flex-shrink-0" />
              <div>
                <p className="text-[10px] tracking-[0.4em] uppercase text-[#D4C4A8] mb-2">Sobre o pagamento</p>
                <p className="text-sm text-[#F0E8D8] leading-relaxed">
                  O pagamento é tratado após analisarmos e aprovarmos o teu pedido. Receberás um email com todos os detalhes de pagamento.
                </p>
              </div>
            </div>

            <Button
              type="submit"
              disabled={loading || !shippingMethod}
              className="w-full bg-[#0D0D0D] text-[#F0E8D8] hover:bg-[#8C7D67] disabled:opacity-40 tracking-widest uppercase text-xs font-bold rounded-none h-12"
            >
              {loading ? 'A enviar pedido...' : 'Fazer Pedido'}
            </Button>
          </form>

          {/* ── Order summary ── */}
          <div className="h-fit">
            <div className="bg-[#EDE5D8] p-6 border border-[#D4C4A8]">
              <p className="text-[10px] tracking-[0.4em] uppercase text-[#8C7D67] mb-5">Resumo do Pedido</p>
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
              <div className="space-y-2">
                <div className="flex justify-between items-baseline">
                  <span className="text-xs tracking-widest uppercase text-[#8C7D67]">Subtotal</span>
                  <span className="text-sm text-[#0D0D0D]">€{totalPrice().toFixed(2)}</span>
                </div>
                <div className="flex justify-between items-baseline">
                  <span className="text-xs tracking-widest uppercase text-[#8C7D67]">Envio</span>
                  <span className="text-sm text-[#0D0D0D]">
                    {shippingMethod === null
                      ? '—'
                      : shippingFee === 0
                      ? 'Grátis'
                      : shippingFee == null
                      ? 'A calcular'
                      : `€${shippingFee.toFixed(2)}`}
                  </span>
                </div>
                <Separator className="bg-[#D4C4A8]" />
                <div className="flex justify-between items-baseline pt-1">
                  <span className="text-xs tracking-widest uppercase text-[#8C7D67]">Total</span>
                  <div className="text-right">
                    <span className="text-xl font-black text-[#0D0D0D]">€{grandTotal.toFixed(2)}</span>
                    {shippingMethod === 'mail' && (
                      <p className="text-[10px] text-[#8C7D67] mt-0.5">
                        {estimate.overweight ? '+ envio a calcular' : 'envio estimado'}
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
