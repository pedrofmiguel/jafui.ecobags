'use client'

import Link from 'next/link'
import Image from 'next/image'
import { Heart } from 'lucide-react'
import { useWishlistStore } from '@/lib/stores/wishlist'
import type { Product } from '@/types'

interface ProductCardProps {
  product: Product
}

export function ProductCard({ product }: ProductCardProps) {
  const { addItem, removeItem, hasItem } = useWishlistStore()
  const wished = hasItem(product.id)
  const image = product.images[0] ?? null

  function toggleWishlist(e: React.MouseEvent) {
    e.preventDefault()
    if (wished) {
      removeItem(product.id)
    } else {
      addItem({
        product_id: product.id,
        name: product.name,
        price: product.price,
        image: image ?? '',
        slug: product.slug,
      })
    }
  }

  return (
    <Link href={`/products/${product.slug}`} className="group block">
      <div className="relative aspect-[3/4] bg-[#D5C5B0] rounded-sm overflow-hidden">
        {image ? (
          <Image
            src={image}
            alt={product.name}
            fill
            className="object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <span className="text-[#A89880] text-xs tracking-widest uppercase">Sem imagem</span>
          </div>
        )}

        {product.is_surprise && (
          <span className="absolute top-2 left-2 bg-ink text-[#F7F3EE] text-[9px] tracking-widest uppercase px-2 py-0.5">
            Surpresa
          </span>
        )}

        <button
          onClick={toggleWishlist}
          aria-label={wished ? 'Remover dos favoritos' : 'Adicionar aos favoritos'}
          className="absolute top-2 right-2 w-7 h-7 flex items-center justify-center rounded-full bg-[#C4B49C]/80 backdrop-blur-sm text-ink hover:bg-[#C4B49C] transition-colors"
        >
          <Heart
            size={13}
            className={wished ? 'fill-ink stroke-ink' : 'stroke-ink'}
          />
        </button>
      </div>

      <div className="mt-3 space-y-1">
        <p className="text-xs tracking-widest uppercase text-ink font-medium truncate">
          {product.name}
        </p>
        <p className="text-sm text-[#8C7D67]">€{product.price.toFixed(2)}</p>
      </div>
    </Link>
  )
}
