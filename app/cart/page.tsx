'use client'

import { useCartStore } from '@/lib/stores/cart'
import { useT } from '@/components/i18n/I18nProvider'
import { Minus, Plus, Trash2 } from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'

/**
 * The "como funciona" panel that used to sit here is one line and a link now.
 * It restated the four steps that already have their own page, in Portuguese
 * strings hardcoded past the dictionary, so an English visitor read the whole
 * block in Portuguese. Both problems go away by pointing at the page that
 * owns the explanation.
 */
export default function CartPage() {
  const { items, removeItem, updateQuantity, totalPrice } = useCartStore()
  const { t } = useT()

  if (items.length === 0) {
    return (
      <div className="max-w-[1100px] mx-auto px-6 sm:px-8 pt-32 pb-28">
        <div className="rise max-w-[46ch]">
          <p className="text-[11px] text-ink-faint mb-4">{t.cart.emptyLabel}</p>
          <h1 className="text-[30px] sm:text-[40px] leading-[1.1] tracking-[-0.02em] text-ink mb-5">
            {t.cart.title}
          </h1>
          <p className="text-[14px] text-ink-muted leading-[1.6] mb-10">{t.cart.emptyLong}</p>
          <Link
            href="/products"
            className="inline-block border border-ink text-ink text-[13px] px-10 py-3.5 transition-[background-color,color,scale] duration-150 hover:bg-ink hover:text-paper active:scale-[0.96]"
          >
            {t.cart.continueShopping}
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-[1100px] mx-auto px-6 sm:px-8 pt-32 pb-28">

      <header className="rise mb-14">
        <p className="text-[11px] text-ink-faint mb-4">{t.cart.summary}</p>
        <h1 className="text-[30px] sm:text-[40px] leading-[1.1] tracking-[-0.02em] text-ink">
          {t.cart.title}
        </h1>
      </header>

      <div className="rise" style={{ animationDelay: '100ms' }}>
        {items.map((item) => {
          const key = item.variant?.id ?? item.product_id
          return (
            <article key={key} className="flex gap-6 py-8 border-t border-border">
              <Link
                href={`/products/${item.slug}`}
                className="relative w-24 h-28 sm:w-28 sm:h-32 bg-[#EFEFEF] flex-shrink-0 overflow-hidden"
              >
                {item.image && (
                  <Image src={item.image} alt={item.name} fill sizes="112px" className="object-cover" />
                )}
                <span
                  aria-hidden
                  className="absolute inset-0 pointer-events-none outline outline-1 -outline-offset-1 outline-[oklch(0_0_0/0.1)]"
                />
              </Link>

              <div className="flex-1 min-w-0 flex flex-col">
                <div className="flex items-baseline justify-between gap-4">
                  <Link
                    href={`/products/${item.slug}`}
                    className="text-[15px] text-ink tracking-[-0.01em] hover:text-ink-muted transition-colors duration-150 truncate"
                  >
                    {item.name}
                  </Link>
                  <p className="text-[15px] text-ink tabular-nums flex-shrink-0">
                    €{(item.price * item.quantity).toFixed(2)}
                  </p>
                </div>

                {item.variant && (
                  <p className="text-[13px] text-ink-muted mt-1">
                    {item.variant.label}: {item.variant.value}
                  </p>
                )}

                <div className="flex items-center gap-3 mt-auto pt-5">
                  <button
                    onClick={() => updateQuantity(item.product_id, item.quantity - 1, item.variant?.id)}
                    aria-label={t.cart.decrease}
                    className="w-7 h-7 flex items-center justify-center border border-border hover:border-ink text-ink-muted hover:text-ink transition-[border-color,color,scale] duration-150 active:scale-[0.96]"
                  >
                    <Minus size={12} strokeWidth={1.5} />
                  </button>
                  <span className="text-[14px] w-6 text-center tabular-nums">{item.quantity}</span>
                  <button
                    onClick={() => updateQuantity(item.product_id, item.quantity + 1, item.variant?.id)}
                    aria-label={t.cart.increase}
                    className="w-7 h-7 flex items-center justify-center border border-border hover:border-ink text-ink-muted hover:text-ink transition-[border-color,color,scale] duration-150 active:scale-[0.96]"
                  >
                    <Plus size={12} strokeWidth={1.5} />
                  </button>
                  <button
                    onClick={() => removeItem(item.product_id, item.variant?.id)}
                    aria-label={t.cart.remove}
                    className="ml-auto text-ink-faint hover:text-ink transition-[color,scale] duration-150 active:scale-[0.96]"
                  >
                    <Trash2 size={14} strokeWidth={1.5} />
                  </button>
                </div>
              </div>
            </article>
          )
        })}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-10 pt-8 border-t border-ink">
        <p className="text-[13px] text-ink-muted leading-[1.6] max-w-[46ch]">
          {t.cart.processNote}{' '}
          <Link href="/como-funciona" className="text-ink hover:text-ink-muted transition-colors duration-150 underline underline-offset-4">
            {t.cart.processLink}
          </Link>
        </p>

        <div className="sm:justify-self-end w-full sm:w-64">
          <div className="flex items-baseline justify-between text-[15px] text-ink">
            <span>{t.cart.total}</span>
            <span className="tabular-nums">€{totalPrice().toFixed(2)}</span>
          </div>
          <Link
            href="/checkout"
            className="mt-5 block text-center bg-ink text-paper text-[13px] py-3.5 transition-[background-color,scale] duration-150 hover:bg-ink-muted active:scale-[0.96]"
          >
            {t.cart.checkout}
          </Link>
        </div>
      </div>
    </div>
  )
}
