import { createClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import Image from 'next/image'
import Link from 'next/link'
import { AddToCartButton } from '@/components/products/AddToCartButton'
import { Badge } from '@/components/ui/badge'
import type { Product } from '@/types'
import { ChevronLeft } from 'lucide-react'

export const revalidate = 60

interface PageProps {
  params: Promise<{ slug: string }>
}

export default async function ProductPage({ params }: PageProps) {
  const { slug } = await params
  const supabase = await createClient()

  const { data: raw } = await supabase
    .from('products')
    .select('*, product_tags(tag_id, tags(id, name, slug)), product_variants(*)')
    .eq('slug', slug)
    .eq('is_active', true)
    .single()

  if (!raw) notFound()

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const product: Product = {
    ...raw,
    tags: raw.product_tags?.map((pt: any) => pt.tags).filter(Boolean) ?? [],
    variants: raw.product_variants ?? [],
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-10">
      <Link
        href="/"
        className="inline-flex items-center gap-1 text-[10px] tracking-widest uppercase text-[#8C7D67] hover:text-ink transition-colors mb-8"
      >
        <ChevronLeft size={12} />
        Back to shop
      </Link>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-10 lg:gap-16">
        {/* Image Gallery */}
        <div className="space-y-3">
          <div className="relative aspect-[4/5] bg-[#D5C5B0] overflow-hidden">
            {product.images[0] ? (
              <Image
                src={product.images[0]}
                alt={product.name}
                fill
                className="object-cover"
                priority
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center">
                <span className="text-[#A89880] text-xs tracking-widest uppercase">No image</span>
              </div>
            )}
          </div>
          {product.images.length > 1 && (
            <div className="grid grid-cols-4 gap-2">
              {product.images.slice(1).map((img, i) => (
                <div key={i} className="relative aspect-square bg-[#D5C5B0] overflow-hidden">
                  <Image src={img} alt={`${product.name} ${i + 2}`} fill className="object-cover" />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Info */}
        <div className="space-y-6">
          {product.is_surprise && (
            <span className="inline-block bg-ink text-[#F7F3EE] text-[9px] tracking-widest uppercase px-2 py-0.5">
              Surprise Item
            </span>
          )}

          <div>
            <h1 className="text-2xl md:text-3xl font-light tracking-[0.1em] uppercase text-ink">
              {product.name}
            </h1>
            <p className="text-xl text-ink mt-2">€{product.price.toFixed(2)}</p>
          </div>

          {product.tags && product.tags.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {product.tags.map((tag) => (
                <Badge
                  key={tag.id}
                  variant="outline"
                  className="text-[9px] tracking-widest uppercase border-[#A89880] text-[#8C7D67] rounded-none"
                >
                  {tag.name}
                </Badge>
              ))}
            </div>
          )}

          {product.description && (
            <p className="text-sm text-[#8C7D67] leading-relaxed">{product.description}</p>
          )}

          <AddToCartButton product={product} />

          <p className="text-[10px] text-[#A89880] tracking-wide leading-relaxed">
            Each piece is unique — made from upcycled fabrics. Minor variations in colour and texture
            are part of the charm.
          </p>
        </div>
      </div>
    </div>
  )
}
