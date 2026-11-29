'use client'

import { useLayoutEffect, useRef } from 'react'
import Image from 'next/image'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useT } from '@/components/i18n/I18nProvider'

/** Where an arrow goes once it has run out of photographs: another option of the piece. */
export interface GalleryStep {
  /** Said to a screen reader and shown on hover: "Seguinte: Mostarda". */
  label: string
  go: () => void
}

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
  /**
   * The previous and next option, for a piece that comes in several: the
   * arrows step through this option's photographs and then on to the next
   * option (or, going back, the previous one's last photograph). Null, or
   * absent, where there is nowhere to go: the arrow at that end hides.
   */
  prevOption?: GalleryStep | null
  nextOption?: GalleryStep | null
  /**
   * The options share the piece's photographs (one photograph of every
   * numbered piece), so the arrows go straight from option to option rather
   * than through the same photographs again for each.
   */
  optionsShareImages?: boolean
}

/** A photograph's place in the track, from where the track is scrolled to. */
function shownIndex(track: HTMLElement): number {
  return track.clientWidth ? Math.round(track.scrollLeft / track.clientWidth) : 0
}

function prefersReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

/**
 * The product's photographs: one large, swiped sideways on a phone, and the
 * thumbnails under it.
 *
 * The track is the browser's own sideways scroll with snapping, not a
 * script moving it, so a swipe on a phone has the feel of every other
 * swipe on that phone (momentum, the edge bounce) and a trackpad scrolls it
 * too. A script only scrolls it for the arrows, the thumbnails, and when
 * the photograph changes from outside (another colour chosen, or the large
 * view paged through). A swipe only ever moves between this option's own
 * photographs.
 *
 * The arrows sit outside the photograph (client, 29 Nov 2026): in the
 * margins beside it from lg up, at the two ends of the thumbnail row on a
 * phone, where the photograph runs the full width. They go through this
 * option's photographs and then on to the next option, which becomes the
 * chosen one (prevOption, nextOption): the way to look through every colour
 * of a piece without reaching for the dots.
 *
 * On a phone the frame is 4:3, the shape most of the photographs are, so a
 * landscape photograph fills it instead of sitting between two empty bands
 * (those bands were the "big gaps" above and below the photo). From lg up
 * it stays square, as the frame draws it. Photographs are contained, never
 * cropped: another shape letterboxes.
 */
export function ProductGallery({
  images,
  active,
  onActive,
  onOpen,
  name,
  soldOut,
  prevOption = null,
  nextOption = null,
  optionsShareImages = false,
}: ProductGalleryProps) {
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

  // What each arrow does now: the next photograph of this option while
  // there is one, then the next option. Null where there is nowhere to go.
  const photoBefore = !optionsShareImages && active > 0
  const photoAfter = !optionsShareImages && active < n - 1
  const prevLabel = photoBefore ? t.product.prevImage : (prevOption?.label ?? null)
  const nextLabel = photoAfter ? t.product.nextImage : (nextOption?.label ?? null)

  function stepBack() {
    if (photoBefore) go(active - 1)
    else prevOption?.go()
  }
  function stepOn() {
    if (photoAfter) go(active + 1)
    else nextOption?.go()
  }

  // 44px to the finger, the circle inside 32px: the same arrows as Sobre's.
  const face =
    'grid place-items-center size-8 rounded-full border border-ink text-ink transition-[background-color] duration-200 group-hover:bg-ink/[0.06]'
  const arrow = (label: string, dir: 'prev' | 'next', className: string) => (
    <button
      type="button"
      onClick={dir === 'prev' ? stepBack : stepOn}
      aria-label={label}
      title={label}
      className={`group grid place-items-center transition-[opacity,scale] duration-150 active:scale-[0.92] ${className}`}
    >
      <span className={face}>
        {dir === 'prev' ? (
          <ChevronLeft size={16} strokeWidth={1.5} aria-hidden />
        ) : (
          <ChevronRight size={16} strokeWidth={1.5} aria-hidden />
        )}
      </span>
    </button>
  )

  // The row under the photograph: on a phone it carries the arrows, so it
  // shows whenever there is an arrow; from lg up only for the thumbnails.
  const hasArrows = Boolean(prevLabel || nextLabel)
  const showRow = n > 1 || hasArrows

  return (
    <div>
      <div className="relative">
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

        {/* From lg up, in the margins either side of the photograph. */}
        {prevLabel && arrow(prevLabel, 'prev', 'max-lg:hidden absolute top-1/2 -translate-y-1/2 -left-16 size-11')}
        {nextLabel && arrow(nextLabel, 'next', 'max-lg:hidden absolute top-1/2 -translate-y-1/2 -right-16 size-11')}

        {soldOut && (
          <span className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <span className="bg-paper px-4 py-2 text-[13px] sm:text-[14px] tracking-[0.14em] uppercase text-ink">
              {t.product.soldOut}
            </span>
          </span>
        )}
      </div>

      {showRow && (
        <div className={n > 1 ? '' : 'lg:hidden'}>
          {/* Rules off the image column only, as in the frame. A thumbnail
              brings its photograph into the large place; it is the large one
              that opens over the page, on a tap. On a phone the arrows stand
              at the two ends of the row, the thumbnails between them. */}
          <div className="border-t border-ink mt-3 lg:mt-4" />
          <div className="mt-3 lg:mt-5 flex items-center gap-2 lg:block">
            {/* Kept in place when there is nowhere to go, so the thumbnails do not shift. */}
            <span className="lg:hidden shrink-0 w-8 h-11 grid place-items-center">
              {prevLabel && arrow(prevLabel, 'prev', 'w-8 h-11')}
            </span>
            <div className="flex-1 min-w-0 grid grid-cols-5 gap-2 lg:gap-5">
              {n > 1 &&
                images.map((img, i) => (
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
            <span className="lg:hidden shrink-0 w-8 h-11 grid place-items-center">
              {nextLabel && arrow(nextLabel, 'next', 'w-8 h-11')}
            </span>
          </div>
        </div>
      )}
    </div>
  )
}
