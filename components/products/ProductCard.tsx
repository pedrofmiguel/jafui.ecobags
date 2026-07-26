'use client'

import { useState, useEffect } from 'react'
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
  const [mounted, setMounted] = useState(false)
  useEffect(() => { setMounted(true) }, [])
  const wished = mounted && hasItem(product.id)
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
      {/* Image container — black base so photos always pop */}
      <div className="relative aspect-[3/4] bg-[#0D0D0D] overflow-hidden">
        {image ? (
          <Image
            src={image}
            alt={product.name}
            fill
            className="object-cover transition-transform duration-700 group-hover:scale-105"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <span className="text-[#D4C4A8]/40 text-[10px] tracking-widest uppercase">Sem imagem</span>
          </div>
        )}

        {/* FEATURE ON HOLD: surpresa badge
        {product.is_surprise && (
          <span className="absolute top-2 left-2 bg-[#F0E8D8] text-[#0D0D0D] text-[9px] tracking-widest uppercase px-2 py-0.5 font-bold">
            Surpresa
          </span>
        )}
        */}

        {/* Wishlist button */}
        <button
          onClick={toggleWishlist}
          aria-label={wished ? 'Remover dos favoritos' : 'Adicionar aos favoritos'}
          className={`absolute top-2 right-2 w-7 h-7 flex items-center justify-center transition-colors ${
            wished ? 'bg-[#F0E8D8]' : 'bg-[#0D0D0D]/60 hover:bg-[#F0E8D8]'
          }`}
        >
          <Heart
            size={13}
            className={wished ? 'fill-[#0D0D0D] stroke-[#0D0D0D]' : 'stroke-[#F0E8D8]'}
          />
        </button>

        {/* Hover overlay with dashed border */}
        <div className="absolute inset-2 border border-dashed border-white/0 group-hover:border-white/20 transition-all duration-500 pointer-events-none" />
      </div>

      {/* Info */}
      <div className="mt-3 flex items-start justify-between gap-2">
        <p className="text-[11px] tracking-widest uppercase text-[#0D0D0D] font-black truncate">
          {product.name}
        </p>
        <p className="text-[11px] tracking-wide text-[#0D0D0D]/60 flex-shrink-0">
          €{product.price.toFixed(2)}
        </p>
      </div>
    </Link>
  )
}
