'use client'

import { useCartStore } from '@/lib/stores/cart'
import { useT } from '@/components/i18n/I18nProvider'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { Minus, Plus, Trash2 } from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'

export default function CartPage() {
  const { items, removeItem, updateQuantity, totalPrice } = useCartStore()
  const { t } = useT()

  if (items.length === 0) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-24 text-center">
        <p className="text-[10px] tracking-[0.4em] uppercase text-[#8C7D67] mb-2">{t.cart.emptyLabel}</p>
        <h1 className="text-3xl font-light tracking-[0.15em] uppercase text-ink mb-6">{t.cart.title}</h1>
        <p className="text-sm text-[#8C7D67] mb-8">{t.cart.emptyLong}</p>
        <Link href="/products">
          <Button className="bg-ink text-[#F7F3EE] hover:bg-[#8C7D67] tracking-widest uppercase text-xs font-light rounded-none h-11 px-8">
            {t.cart.continueShopping}
          </Button>
        </Link>
      </div>
    )
  }

  return (
    <div className="max-w-3xl mx-auto px-4 py-16">
      <div className="mb-10">
        <p className="text-[10px] tracking-[0.4em] uppercase text-[#8C7D67] mb-1">{t.cart.summary}</p>
        <h1 className="text-3xl font-light tracking-[0.15em] uppercase text-ink">{t.cart.title}</h1>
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

      {/* How it works — compact */}
      <div className="mt-10 bg-[#EDE5D8] p-5 space-y-3">
        <p className="text-[10px] tracking-widest uppercase text-[#8C7D67]">Como funciona</p>
        <ol className="space-y-1.5">
          {[
            'Submetes o pedido — sem pagamento imediato.',
            'Verificamos o stock manualmente no atelier.',
            'Enviamos-te um email com os detalhes de pagamento.',
          ].map((text, i) => (
            <li key={i} className="flex items-start gap-2.5 text-xs text-[#8C7D67] leading-relaxed">
              <span className="flex-shrink-0 w-4 h-4 bg-ink text-[#F7F3EE] text-[9px] flex items-center justify-center mt-px">
                {i + 1}
              </span>
              {text}
            </li>
          ))}
        </ol>
        <Link href="/como-funciona" className="text-[10px] tracking-widest uppercase text-ink/60 hover:text-ink transition-colors">
          Saber mais →
        </Link>
      </div>

      <div className="mt-8 flex flex-col items-end gap-4">
        <div className="flex justify-between w-full sm:w-72 text-sm font-medium text-ink">
          <span className="tracking-wide">{t.cart.total}</span>
          <span>€{totalPrice().toFixed(2)}</span>
        </div>
        <Link href="/checkout">
          <Button className="bg-ink text-[#F7F3EE] hover:bg-[#8C7D67] tracking-widest uppercase text-xs font-light rounded-none h-12 px-10">
            {t.cart.checkout}
          </Button>
        </Link>
      </div>
    </div>
  )
}
