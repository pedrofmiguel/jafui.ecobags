'use client'

import { Sheet, SheetClose, SheetContent, SheetTitle } from '@/components/ui/sheet'
import { useCartStore } from '@/lib/stores/cart'
import { useT } from '@/components/i18n/I18nProvider'
import { Trash2, X } from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'
import { formatPrice } from '@/lib/format'
import { productName } from '@/lib/products'

interface CartDrawerProps {
  open: boolean
  onClose: () => void
}

const button = 'block text-center text-[13px] py-3.5 transition-[background-color,color,scale] duration-150 active:scale-[0.96]'

/**
 * The basket, from the header. Set in the cart page's language rather than
 * the old sand theme: white, the 11px faint label over the title, lines
 * ruled off with the same hairline, the total under a black rule, and the
 * checkout button. The links are styled links, not links wrapped round
 * buttons, which made two nested controls out of one.
 *
 * It is the only cart: the /cart page repeated the same lines, total and
 * button, so the drawer no longer links to it. What /cart added, the note on
 * how paying works, sits here above the button instead, so the shortcut to
 * checkout no longer skips it.
 *
 * It slides fully in from the right on the iOS drawer curve, and leaves a
 * little faster than it came.
 */
export function CartDrawer({ open, onClose }: CartDrawerProps) {
  const { items, removeItem, totalPrice } = useCartStore()
  const { t, locale } = useT()
  // Counted the way the header's badge counts, so the two always agree.
  const pieces = items.reduce((n, i) => n + i.quantity, 0)

  return (
    <Sheet open={open} onOpenChange={(v) => !v && onClose()}>
      <SheetContent
        showCloseButton={false}
        className="gap-0 p-0 bg-paper text-ink border-border shadow-none data-[side=right]:w-full data-[side=right]:sm:max-w-[440px] duration-[450ms] ease-[cubic-bezier(0.32,0.72,0,1)] data-ending-style:duration-300 data-[side=right]:data-starting-style:translate-x-full data-[side=right]:data-ending-style:translate-x-full motion-reduce:transition-none"
      >
        <header className="flex items-start justify-between gap-6 px-6 sm:px-8 pt-8 pb-7">
          <div>
            <p className="text-[11px] text-ink-faint mb-3 tabular-nums">
              {pieces > 0
                ? `${pieces} ${pieces === 1 ? t.shop.oneProduct : t.shop.manyProducts}`
                : t.cart.emptyLabel}
            </p>
            <SheetTitle className="text-[26px] leading-[1.1] tracking-[-0.02em] text-ink font-normal">
              {t.cart.title}
            </SheetTitle>
          </div>
          <SheetClose
            aria-label={t.cart.close}
            className="-mr-[13px] -mt-[13px] grid place-items-center size-11 text-ink-muted hover:text-ink transition-[color,scale] duration-150 active:scale-[0.96]"
          >
            <X size={18} strokeWidth={1.5} />
          </SheetClose>
        </header>

        {items.length === 0 ? (
          <div className="flex-1 flex flex-col justify-center items-start px-6 sm:px-8 pb-24 border-t border-border">
            <p className="text-[14px] text-ink-muted leading-[1.6] mb-8">{t.cart.emptyLong}</p>
            <Link
              href="/products"
              onClick={onClose}
              className={`${button} px-10 border border-ink text-ink hover:bg-ink hover:text-paper`}
            >
              {t.cart.continueShopping}
            </Link>
          </div>
        ) : (
          <>
            <ul className="flex-1 overflow-y-auto overscroll-contain px-6 sm:px-8">
              {items.map((item) => {
                const key = item.variant?.id ?? item.product_id
                const href = `/products/${item.slug}`
                return (
                  <li key={key} className="flex gap-5 py-6 border-t border-border">
                    {/* The name beside it is the link a screen reader hears;
                        the photograph repeats it for the pointer only. */}
                    <Link
                      href={href}
                      onClick={onClose}
                      aria-hidden
                      tabIndex={-1}
                      className="relative w-20 h-24 sm:w-[88px] sm:h-[108px] bg-[#EFEFEF] flex-shrink-0 overflow-hidden"
                    >
                      {item.image && (
                        <Image src={item.image} alt="" fill sizes="88px" className="object-cover" />
                      )}
                    </Link>

                    <div className="flex-1 min-w-0 flex flex-col">
                      <div className="flex items-baseline justify-between gap-4">
                        <Link
                          href={href}
                          onClick={onClose}
                          className="text-[15px] text-ink tracking-[-0.01em] hover:text-ink-muted transition-colors duration-150 truncate"
                        >
                          {productName(item, locale)}
                        </Link>
                        <p className="text-[15px] text-ink tabular-nums flex-shrink-0">
                          {formatPrice(item.price * item.quantity, locale)}
                        </p>
                      </div>

                      {item.variant && (
                        <p className="text-[13px] text-ink-muted mt-1">
                          {item.variant.label}: {item.variant.value}
                        </p>
                      )}

                      {/* No quantity: every piece is one of a kind. A 44px
                          target, overhanging so the icon keeps its place. */}
                      <div className="flex items-center gap-3 mt-auto pt-2">
                        <button
                          type="button"
                          onClick={() => removeItem(item.product_id, item.variant?.id)}
                          aria-label={t.cart.remove}
                          className="ml-auto -mr-[15px] -mb-[15px] grid place-items-center size-11 text-ink-muted hover:text-ink transition-[color,scale] duration-150 active:scale-[0.96]"
                        >
                          <Trash2 size={14} strokeWidth={1.5} />
                        </button>
                      </div>
                    </div>
                  </li>
                )
              })}
            </ul>

            <footer className="px-6 sm:px-8 pt-6 pb-8 border-t border-ink">
              <div className="flex items-baseline justify-between text-[15px] text-ink">
                <span>{t.cart.total}</span>
                <span className="tabular-nums">{formatPrice(totalPrice(), locale)}</span>
              </div>
              <p className="mt-4 text-[13px] text-ink-muted leading-[1.55]">
                {t.cart.processNote}{' '}
                <Link
                  href="/como-funciona"
                  onClick={onClose}
                  className="text-ink underline underline-offset-4 hover:text-ink-muted transition-colors duration-150"
                >
                  {t.cart.processLink}
                </Link>
              </p>
              <Link
                href="/checkout"
                onClick={onClose}
                className={`mt-6 ${button} bg-ink text-paper hover:bg-ink-muted`}
              >
                {t.cart.checkout}
              </Link>
            </footer>
          </>
        )}
      </SheetContent>
    </Sheet>
  )
}
