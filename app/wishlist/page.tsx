'use client'

import { useWishlistStore } from '@/lib/stores/wishlist'
import { useCartStore } from '@/lib/stores/cart'
import { useIsMounted } from '@/lib/hooks/useIsMounted'
import { OpeningSaved } from '@/components/ui/OpeningSaved'
import { useT } from '@/components/i18n/I18nProvider'
import { X } from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'
import { toast } from 'sonner'
import { formatPrice } from '@/lib/format'
import { productName } from '@/lib/products'

export default function WishlistPage() {
  const { items, removeItem } = useWishlistStore()
  const { addItem } = useCartStore()
  const { t, locale } = useT()
  // The saved favourites are the browser's: until they have been read, say
  // so rather than call the list empty (components/ui/OpeningSaved).
  const mounted = useIsMounted()

  function moveToCart(item: (typeof items)[number]) {
    addItem({
      product_id: item.product_id,
      name: item.name,
      name_en: item.name_en,
      price: item.price,
      image: item.image,
      slug: item.slug,
      quantity: 1,
    })
    removeItem(item.product_id)
    toast.success(t.wishlist.movedToCart)
  }

  if (!mounted) return <OpeningSaved title={t.wishlist.title} message={t.wishlist.loading} />

  if (items.length === 0) {
    return (
      <div className="max-w-[1100px] mx-auto px-6 sm:px-8 pt-32 pb-28">
        <div className="rise max-w-[46ch]">
          <p className="text-[11px] text-ink-faint mb-4">{t.wishlist.savedLabel}</p>
          <h1 className="text-[30px] sm:text-[40px] leading-[1.1] tracking-[-0.02em] text-ink mb-5">
            {t.wishlist.title}
          </h1>
          <p className="text-[14px] text-ink-muted leading-[1.6] mb-10">{t.wishlist.empty}</p>
          <Link
            href="/products"
            className="inline-block border border-ink text-ink text-[13px] px-10 py-3.5 transition-[background-color,color,scale] duration-150 hover:bg-ink hover:text-paper active:scale-[0.96]"
          >
            {t.wishlist.explore}
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-[1440px] mx-auto px-6 sm:px-10 pt-32 pb-28">

      <header className="rise flex items-baseline justify-between gap-6 mb-12">
        <div>
          <p className="text-[11px] text-ink-faint mb-4">{t.wishlist.savedLabel}</p>
          <h1 className="text-[30px] sm:text-[40px] leading-[1.1] tracking-[-0.02em] text-ink">
            {t.wishlist.title}
          </h1>
        </div>
        <p className="text-[11px] text-ink-faint tabular-nums flex-shrink-0">
          {String(items.length).padStart(2, '0')}
        </p>
      </header>

      <div
        className="rise grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-5 gap-y-10"
        style={{ animationDelay: '100ms' }}
      >
        {items.map((item) => (
          <div key={item.product_id} className="group bg-paper">
            <div className="relative aspect-[4/3] overflow-hidden bg-[#EFEFEF]">
              <Link href={`/products/${item.slug}`} className="block w-full h-full">
                {item.image ? (
                  <Image
                    src={item.image}
                    alt={productName(item, locale)}
                    fill
                    sizes="(max-width: 768px) 50vw, 25vw"
                    className="object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03] motion-reduce:transition-none"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <span className="text-ink-faint text-[10px]">{t.product.noImage}</span>
                  </div>
                )}
              </Link>


              <button
                onClick={() => removeItem(item.product_id)}
                aria-label={t.cart.remove}
                className="absolute top-2.5 right-2.5 w-9 h-9 flex items-center justify-center bg-paper/85 backdrop-blur-[2px] text-ink-muted hover:text-ink hover:bg-paper transition-[background-color,color,scale] duration-150 active:scale-[0.96]"
              >
                <X size={12} strokeWidth={1.5} />
              </button>
            </div>

            {/* Flush with the photograph's edges and set as the shop's cards
                set theirs (ProductCard). */}
            <div className="pt-3 pb-3.5 border-t border-rule/30">
              <div className="flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-3">
                <p className="text-[15px] sm:text-[16px] font-semibold text-ink line-clamp-2 sm:line-clamp-1">{productName(item, locale)}</p>
                <p className="text-[15px] sm:text-[16px] font-medium text-ink tabular-nums flex-shrink-0">
                  {formatPrice(item.price, locale)}
                </p>
              </div>
              <button
                onClick={() => moveToCart(item)}
                className="mt-3 w-full border border-border hover:border-ink text-ink-muted hover:text-ink text-[12px] py-2 transition-[border-color,color,scale] duration-150 active:scale-[0.96]"
              >
                {t.wishlist.addToCart}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
