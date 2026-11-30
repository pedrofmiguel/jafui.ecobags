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

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(0)}
        aria-label={`${alt}: ${openLabel}`}
        // A hairline round it, in the sand page's own line (the shops' list
        // uses it too), so a poster of the page's colour still has an edge.
        className="block w-full max-w-[540px] border border-jf-sand-line cursor-zoom-in transition-[scale] duration-150 active:scale-[0.995]"
      >
        <Image
          src={src}
          alt={alt}
          width={width}
          height={height}
          sizes="(max-width: 640px) 100vw, 540px"
          className="w-full h-auto"
          priority
        />
      </button>
      <Lightbox images={[src]} index={open} onIndex={setOpen} onClose={() => setOpen(null)} alt={alt} />
    </>
  )
}
