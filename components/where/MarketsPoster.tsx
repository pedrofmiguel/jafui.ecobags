'use client'

import { useState } from 'react'
import Image from 'next/image'
import { Lightbox } from '@/components/ui/Lightbox'

interface MarketsPosterProps {
  src: string
  width: number
  height: number
  /** The section's title, which is also what the image is. */
  alt: string
  openLabel: string
}

/**
 * The month's markets, as the image she posts on Instagram. Those carry
 * their dates and places as small writing, so a click opens it full size.
 */
export function MarketsPoster({ src, width, height, alt, openLabel }: MarketsPosterProps) {
  const [open, setOpen] = useState<number | null>(null)
  // As big as it can usefully be, so the dates read without opening it
  // (client, 2 and 9 Dec 2026): edge to edge on a phone, 640px on a tablet,
  // and on a computer 900px wide when portrait or square, the page's full
  // width when landscape.
  const wide = width > height

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(0)}
        aria-label={`${alt}: ${openLabel}`}
        // A hairline round it, in the sand page's own line (the shops' list
        // uses it too), so a poster of the page's colour still has an edge.
        // On a phone it runs past the page's margins to the screen's edges,
        // ruled above and below only.
        className={`block -mx-6 w-[calc(100%+3rem)] sm:mx-0 sm:w-full sm:max-w-[640px] ${wide ? 'lg:max-w-none' : 'lg:max-w-[900px]'} border-y sm:border border-jf-sand-line cursor-zoom-in transition-[scale] duration-150 active:scale-[0.995]`}
      >
        <Image
          src={src}
          alt={alt}
          width={width}
          height={height}
          sizes={wide ? '(max-width: 640px) 100vw, (max-width: 1024px) 640px, 1052px' : '(max-width: 640px) 100vw, (max-width: 1024px) 640px, 900px'}
          className="w-full h-auto"
          priority
        />
      </button>
      <Lightbox images={[src]} index={open} onIndex={setOpen} onClose={() => setOpen(null)} alt={alt} />
    </>
  )
}
