'use client'

import { useEffect, useRef } from 'react'
import Image from 'next/image'

/** Flags the asset's box so CSS swaps the image for its colour block. */
function markMissing(img: HTMLImageElement) {
  img.closest('.jf-asset')?.setAttribute('data-missing', '')
}

/**
 * An image on the front page that may not exist yet. Files are dropped into
 * public/home/ under the fixed names the plan gives (scrap-rust.webp,
 * slot-sofa.webp and so on), so swapping one changes the site with no code
 * change. Until a file is there, a solid block in its palette colour stands
 * in, never a broken image: the switch is the `.jf-asset[data-missing]` rule
 * in globals.css, set from here when the image fails.
 *
 * A sized image keeps the file's own proportions, `ratio` only shaping the
 * stand-in. A `fill` image covers the box it is placed in, as the
 * statement's slots need.
 */
export function HomeAsset({
  src,
  color,
  ratio,
  width,
  height,
  fill = false,
  sizes,
  priority = false,
  loading,
  className = '',
}: {
  src: string
  /** The stand-in's colour, a CSS colour or var(). */
  color: string
  /** The stand-in's proportions, as CSS aspect-ratio. Sized images only. */
  ratio?: string
  width?: number
  height?: number
  fill?: boolean
  sizes?: string
  priority?: boolean
  /** 'eager' for above-the-fold pieces whose entrance waits on them. */
  loading?: 'eager' | 'lazy'
  className?: string
}) {
  const ref = useRef<HTMLImageElement>(null)

  // An image that failed before hydration never reaches onError.
  useEffect(() => {
    const img = ref.current
    if (img && img.complete && img.naturalWidth === 0) markMissing(img)
  }, [])

  const style = { '--fallback': color, '--fallback-ratio': ratio } as React.CSSProperties

  return (
    <span className={`jf-asset ${fill ? 'absolute inset-0' : 'block'} ${className}`} style={style}>
      {fill ? (
        <Image
          ref={ref}
          src={src}
          alt=""
          fill
          sizes={sizes}
          priority={priority}
          loading={priority ? undefined : loading}
          onError={(e) => markMissing(e.currentTarget)}
          className="object-cover"
        />
      ) : (
        <Image
          ref={ref}
          src={src}
          alt=""
          width={width ?? 800}
          height={height ?? 800}
          sizes={sizes}
          priority={priority}
          loading={priority ? undefined : loading}
          onError={(e) => markMissing(e.currentTarget)}
          className="block w-full h-auto"
        />
      )}
    </span>
  )
}
