'use client'

import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import Image from 'next/image'
import { ChevronLeft, ChevronRight, X } from 'lucide-react'
import { useT } from '@/components/i18n/I18nProvider'
import { useIsMounted } from '@/lib/hooks/useIsMounted'

const pad = (n: number) => String(n).padStart(2, '0')

/**
 * A photograph shown large over the whole page, with the others in its set
 * a tap, an arrow key or a swipe away. Shared by the product page, the
 * coleção cover and the Sobre photographs, so every photo on the site that
 * is content rather than decoration opens the same way.
 *
 * Rendered into <body> rather than where it is used: the Sobre slides move
 * with `translate`, and a fixed element inside a translated one is pinned to
 * that element instead of the screen.
 *
 * Open while `index` is a number. Escape, the close button or a tap on the
 * white around the photo closes it, and focus goes back to whatever opened
 * it. Tab stays inside while it is open.
 */
export function Lightbox({
  images,
  index,
  onIndex,
  onClose,
  alt = '',
}: {
  images: string[]
  index: number | null
  onIndex: (index: number) => void
  onClose: () => void
  alt?: string
}) {
  const { t } = useT()
  const dialog = useRef<HTMLDivElement>(null)
  const closeButton = useRef<HTMLButtonElement>(null)
  const swipe = useRef<{ id: number; x: number } | null>(null)
  // The portal needs <body>, so it renders after hydration only.
  const mounted = useIsMounted()
  const n = images.length
  const open = index !== null && n > 0
  const i = open ? Math.min(Math.max(index, 0), n - 1) : 0

  // Kept in refs so the key handler below is attached once per opening.
  const latest = useRef({ i, n, onIndex, onClose })
  useEffect(() => {
    latest.current = { i, n, onIndex, onClose }
  })

  // The page under it does not scroll, focus starts on the close button and
  // returns to the opener after.
  useEffect(() => {
    if (!open) return
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    closeButton.current?.focus()

    const onKey = (e: KeyboardEvent) => {
      const { i, n, onIndex, onClose } = latest.current
      if (e.key === 'Escape') {
        e.preventDefault()
        onClose()
      } else if (e.key === 'ArrowLeft' && n > 1) {
        onIndex((i - 1 + n) % n)
      } else if (e.key === 'ArrowRight' && n > 1) {
        onIndex((i + 1) % n)
      } else if (e.key === 'Tab' && dialog.current) {
        const controls = Array.from(dialog.current.querySelectorAll<HTMLElement>('button'))
        if (controls.length === 0) return
        const first = controls[0]
        const last = controls[controls.length - 1]
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault()
          last.focus()
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault()
          first.focus()
        }
      }
    }
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = overflow
      // Without scrolling: the page did not move while this was open, and
      // the product photographs' track would otherwise slide back to the
      // photograph that opened this rather than the last one looked at.
      opener?.focus({ preventScroll: true })
    }
  }, [open])

  if (!open || !mounted) return null

  const step = (dir: number) => onIndex((i + dir + n) % n)

  const control =
    'absolute grid place-items-center size-11 text-ink-muted hover:text-ink transition-[color,scale] duration-150 active:scale-[0.94]'

  return createPortal(
    <div
      ref={dialog}
      role="dialog"
      aria-modal="true"
      aria-label={alt || t.product.morePhotos}
      onClick={onClose}
      className="rise fixed inset-0 z-[60] flex items-center justify-center bg-paper"
    >
      <button
        ref={closeButton}
        type="button"
        onClick={onClose}
        aria-label={t.product.close}
        className={`${control} top-[max(12px,env(safe-area-inset-top))] right-[max(12px,env(safe-area-inset-right))]`}
      >
        <X size={22} strokeWidth={1.5} />
      </button>

      {n > 1 && (
        <span
          aria-live="polite"
          className="absolute top-[max(26px,calc(env(safe-area-inset-top)+14px))] left-1/2 -translate-x-1/2 text-[12px] text-ink-muted tabular-nums"
        >
          {pad(i + 1)} / {pad(n)}
        </span>
      )}

      {/* A sideways swipe moves between photographs; a tap on the photo
          itself does not close it. */}
      <div
        onClick={(e) => e.stopPropagation()}
        onPointerDown={(e) => {
          swipe.current = { id: e.pointerId, x: e.clientX }
        }}
        onPointerUp={(e) => {
          const s = swipe.current
          swipe.current = null
          if (!s || s.id !== e.pointerId || n < 2) return
          const dx = e.clientX - s.x
          if (dx < -50) step(1)
          else if (dx > 50) step(-1)
        }}
        className="relative mx-4 h-[78vh] w-full max-w-5xl touch-pan-y select-none sm:mx-20"
      >
        <Image
          key={images[i]}
          src={images[i]}
          alt={alt}
          fill
          sizes="100vw"
          draggable={false}
          className="object-contain"
        />
      </div>

      {n > 1 && (
        <>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              step(-1)
            }}
            aria-label={t.product.prevImage}
            className={`${control} left-[max(4px,env(safe-area-inset-left))] sm:left-4`}
          >
            <ChevronLeft size={26} strokeWidth={1.5} />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              step(1)
            }}
            aria-label={t.product.nextImage}
            className={`${control} right-[max(4px,env(safe-area-inset-right))] sm:right-4`}
          >
            <ChevronRight size={26} strokeWidth={1.5} />
          </button>
        </>
      )}
    </div>,
    document.body
  )
}

/**
 * One photograph that opens in the Lightbox: a button filling its box (the
 * box must be `relative` and sized), with the zoom cursor to say so.
 */
export function ZoomablePhoto({
  src,
  alt = '',
  sizes,
  priority,
  className = '',
}: {
  src: string
  alt?: string
  sizes: string
  priority?: boolean
  className?: string
}) {
  const { t } = useT()
  const [index, setIndex] = useState<number | null>(null)
  return (
    <>
      <button
        type="button"
        onClick={() => setIndex(0)}
        aria-label={t.common.enlargePhoto}
        className="absolute inset-0 block cursor-zoom-in"
      >
        <Image src={src} alt={alt} fill sizes={sizes} priority={priority} className={className} />
      </button>
      <Lightbox images={[src]} index={index} onIndex={setIndex} onClose={() => setIndex(null)} alt={alt} />
    </>
  )
}
