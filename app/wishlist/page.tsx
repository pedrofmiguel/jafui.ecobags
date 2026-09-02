'use client'

import { useWishlistStore } from '@/lib/stores/wishlist'
import { useCartStore } from '@/lib/stores/cart'
import { useT } from '@/components/i18n/I18nProvider'
import { Button } from '@/components/ui/button'
import { Heart, ShoppingBag, X } from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'
import { toast } from 'sonner'

export default function WishlistPage() {
  const { items, removeItem } = useWishlistStore()
  const { addItem } = useCartStore()
  const { t } = useT()

  function moveToCart(item: (typeof items)[number]) {
    addItem({
      product_id: item.product_id,
      name: item.name,
      price: item.price,
      image: item.image,
      slug: item.slug,
      quantity: 1,
    })
    removeItem(item.product_id)
    toast.success(t.wishlist.movedToCart)
  }

  if (items.length === 0) {
    return (
      <div className="bg-[#F0E8D8] min-h-screen flex items-center justify-center">
        <div className="max-w-2xl mx-auto px-4 py-24 text-center">
          <Heart size={32} className="mx-auto text-[#A89880] mb-4" />
          <h1 className="text-3xl font-black tracking-[0.15em] uppercase text-[#0D0D0D] mb-4">{t.wishlist.title}</h1>
          <p className="text-sm text-[#8C7D67] mb-8">{t.wishlist.empty}</p>
          <Link href="/products">
            <Button className="bg-[#0D0D0D] text-[#F0E8D8] hover:bg-[#8C7D67] tracking-widest uppercase text-xs font-light rounded-none h-11 px-8">
              {t.wishlist.explore}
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
        <p className="text-[10px] tracking-[0.4em] uppercase text-[#8C7D67] mb-1">Itens guardados</p>
        <h1 className="text-3xl font-black tracking-[0.15em] uppercase text-[#0D0D0D]">Favoritos</h1>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-4 gap-y-8">
        {items.map((item) => (
          <div key={item.product_id} className="group relative">
            <Link href={`/products/${item.slug}`}>
              <div className="relative aspect-[3/4] bg-[#D5C5B0] overflow-hidden">
                {item.image ? (
                  <Image
                    src={item.image}
                    alt={item.name}
                    fill
                    className="object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <span className="text-[#A89880] text-xs">Sem imagem</span>
                  </div>
                )}
              </div>
            </Link>

            <button
              onClick={() => removeItem(item.product_id)}
              className="absolute top-2 right-2 w-7 h-7 flex items-center justify-center bg-[#C4B49C]/80 backdrop-blur-sm text-ink hover:bg-[#C4B49C] transition-colors"
            >
              <X size={12} />
            </button>

            <div className="mt-3 space-y-2">
              <div>
                <p className="text-xs tracking-widest uppercase font-medium text-ink truncate">
                  {item.name}
                </p>
                <p className="text-sm text-[#8C7D67]">€{item.price.toFixed(2)}</p>
              </div>
              <button
                onClick={() => moveToCart(item)}
                className="w-full flex items-center justify-center gap-1.5 border border-[#A89880] hover:border-ink text-ink text-[10px] tracking-widest uppercase py-2 transition-colors"
              >
                <ShoppingBag size={12} />
                {t.wishlist.addToCart}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
    </div>
  )
}
