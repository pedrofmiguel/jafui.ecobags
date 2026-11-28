'use client'

import { useLayoutEffect, useRef } from 'react'
import Image from 'next/image'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useT } from '@/components/i18n/I18nProvider'

interface ProductGalleryProps {
  images: string[]
  /** The photograph on show, an index into images. */
  active: number
  /** A swipe, an arrow or a thumbnail brought another photograph in. */
  onActive: (index: number) => void
  /** A tap on the photograph: open it large. */
  onOpen: (index: number) => void
  name: string
  soldOut: boolean
}

/** A photograph's place in the track, from where the track is scrolled to. */
function shownIndex(track: HTMLElement): number {
  return track.clientWidth ? Math.round(track.scrollLeft / track.clientWidth) : 0
}

function prefersReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

/**
 * The product's photographs: one large, swiped sideways on a phone or
 * stepped with the arrows over it, and the thumbnails under it.
 *
 * The track is the browser's own sideways scroll with snapping, not a
 * script moving it, so a swipe on a phone has the feel of every other
 * swipe on that phone (momentum, the edge bounce) and a trackpad scrolls it
 * too. A script only scrolls it for the arrows, the thumbnails, and when
 * the photograph changes from outside (another colour chosen, or the large
 * view paged through).
 *
 * On a phone the frame is 4:3, the shape most of the photographs are, so a
 * landscape photograph fills it instead of sitting between two empty bands
 * (those bands were the "big gaps" above and below the photo). From lg up
 * it stays square, as the frame draws it. Photographs are contained, never
 * cropped: another shape letterboxes.
 */
export function ProductGallery({ images, active, onActive, onOpen, name, soldOut }: ProductGalleryProps) {
  const { t } = useT()
  const track = useRef<HTMLDivElement>(null)
  // The index the track is at, as far as this component knows: set by a
  // swipe as it lands and by the arrows and thumbnails as they start.
  const shown = useRef(0)
  // While the arrows or a thumbnail scroll the track smoothly, the indexes
  // it passes on the way are not choices; only arriving is.
  const flight = useRef<{ to: number; timer: number } | null>(null)

  const n = images.length

  // A change from outside (another colour, the large view) jumps the track
  // to it. One that came from the track itself is already there.
  useLayoutEffect(() => {
    const el = track.current
    if (!el || active === shown.current) return
    shown.current = active
    el.scrollTo({ left: active * el.clientWidth, behavior: 'auto' })
  }, [active])

  function go(i: number) {
    const el = track.current
    if (!el || i < 0 || i >= n) return
    if (flight.current) window.clearTimeout(flight.current.timer)
    // Cleared on arrival, or after a while in case a finger stops it halfway.
    flight.current = { to: i, timer: window.setTimeout(() => (flight.current = null), 800) }
    shown.current = i
    onActive(i)
    el.scrollTo({ left: i * el.clientWidth, behavior: prefersReducedMotion() ? 'auto' : 'smooth' })
  }

  function onScroll() {
    const el = track.current
    if (!el) return
    const i = shownIndex(el)
    if (flight.current) {
      if (i !== flight.current.to) return
      window.clearTimeout(flight.current.timer)
      flight.current = null
    }
    if (i !== shown.current && i < n) {
      shown.current = i
      onActive(i)
    }
  }

  // Over the photograph and always there on a phone. With a mouse they
  // appear when the pointer is over the photograph, so a still page shows
  // only the photograph.
  const arrow =
    'absolute top-1/2 -translate-y-1/2 z-10 grid place-items-center size-11 transition-[opacity,scale] duration-150 active:scale-[0.92] [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100 focus-visible:opacity-100'
  const arrowFace = 'grid place-items-center size-9 rounded-full bg-paper/85 text-ink shadow-[0_0_0_1px_oklch(0_0_0/0.08)]'

  return (
    <div>
      <div className="group relative">
        <div
          ref={track}
          onScroll={onScroll}
          className="flex overflow-x-auto overscroll-x-contain snap-x snap-mandatory scrollbar-none"
        >
          {n > 0 ? (
            images.map((src, i) => (
              <button
                key={src}
                type="button"
                onClick={() => onOpen(i)}
                // Focus handed back to the photograph that opened the large
                // view, after paging to another there, moves on to the one
                // now on show.
                onFocus={(e) => {
                  if (i === active) return
                  const current = track.current?.children[active]
                  if (current instanceof HTMLElement && current !== e.currentTarget) current.focus({ preventScroll: true })
                }}
                aria-label={t.product.morePhotos}
                // Only the photograph on show is reached with Tab; the
                // arrows and thumbnails reach the rest.
                tabIndex={i === active ? 0 : -1}
                aria-hidden={i === active ? undefined : true}
                // The zoom cursor says the photograph opens larger.
                className="relative w-full shrink-0 snap-center snap-always aspect-[4/3] lg:aspect-square cursor-zoom-in"
              >
                <Image
                  src={src}
                  alt={name}
                  fill
                  priority={i === 0}
                  sizes="(max-width: 1024px) 100vw, 40vw"
                  draggable={false}
                  className={`object-contain select-none ${soldOut ? 'grayscale opacity-45' : ''}`}
                />
              </button>
            ))
          ) : (
            <span className="relative w-full shrink-0 aspect-[4/3] lg:aspect-square bg-[#D9D9D9]" />
          )}
        </div>

        {n > 1 && active > 0 && (
          <button
            type="button"
            onClick={() => go(active - 1)}
            aria-label={t.product.prevImage}
            className={`${arrow} left-1`}
          >
            <span className={arrowFace}>
              <ChevronLeft size={18} strokeWidth={1.5} aria-hidden />
            </span>
          </button>
        )}
        {n > 1 && active < n - 1 && (
          <button
            type="button"
            onClick={() => go(active + 1)}
            aria-label={t.product.nextImage}
            className={`${arrow} right-1`}
          >
            <span className={arrowFace}>
              <ChevronRight size={18} strokeWidth={1.5} aria-hidden />
            </span>
          </button>
        )}

        {soldOut && (
          <span className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <span className="bg-paper px-4 py-2 text-[13px] sm:text-[14px] tracking-[0.14em] uppercase text-ink">
              {t.product.soldOut}
            </span>
          </span>
        )}
      </div>

      {n > 1 && (
        <>
          {/* Rules off the image column only, as in the frame. A thumbnail
              brings its photograph into the large place; it is the large one
              that opens over the page, on a tap. */}
          <div className="border-t border-ink mt-3 lg:mt-4" />
          <div className="mt-3 lg:mt-5 grid grid-cols-5 gap-3 lg:gap-5">
            {images.map((img, i) => (
              <button
                key={img}
                type="button"
                onClick={() => go(i)}
                aria-label={`${t.product.showPhoto}: ${name} ${i + 1}`}
                aria-pressed={i === active}
                className={`relative aspect-square overflow-hidden bg-[#D9D9D9] transition-[opacity,scale] duration-150 active:scale-[0.96] ${
                  i === active ? 'opacity-100' : 'opacity-55 hover:opacity-85'
                }`}
              >
                <Image src={img} alt="" fill sizes="110px" className="object-cover" />
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  )
}
