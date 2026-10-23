'use client'

import { useCallback, useSyncExternalStore } from 'react'
import useEmblaCarousel from 'embla-carousel-react'
import { ChevronLeft, ChevronRight } from 'lucide-react'

interface DragTrackProps {
  children: React.ReactNode
  /** Accessible name for the group, e.g. the section's heading. */
  label: string
  className?: string
  /** Applied to the inner flex row, for bleed margins and the like. */
  trackClassName?: string
}

const MOTION_QUERY = '(prefers-reduced-motion: reduce)'

function usePrefersReducedMotion(): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const mq = window.matchMedia(MOTION_QUERY)
      mq.addEventListener('change', onChange)
      return () => mq.removeEventListener('change', onChange)
    },
    () => window.matchMedia(MOTION_QUERY).matches,
    () => false
  )
}

type Embla = ReturnType<typeof useEmblaCarousel>[1]

/**
 * Reads one boolean off the carousel, kept in step with its own events.
 *
 * Calling setState from an effect body to seed this trips
 * react-hooks/set-state-in-effect. Subscribing instead is both the rule's
 * intent and simpler: the snapshot is read on demand, so there is no moment
 * where React's copy and the carousel's disagree.
 */
function useEmblaFlag(embla: Embla, read: (e: NonNullable<Embla>) => boolean): boolean {
  const subscribe = useCallback(
    (onChange: () => void) => {
      if (!embla) return () => {}
      embla.on('select', onChange).on('reInit', onChange)
      return () => {
        embla.off('select', onChange).off('reInit', onChange)
      }
    },
    [embla]
  )
  return useSyncExternalStore(
    subscribe,
    () => (embla ? read(embla) : false),
    () => false
  )
}

const readPrev = (e: NonNullable<Embla>) => e.canScrollPrev()
const readNext = (e: NonNullable<Embla>) => e.canScrollNext()

/**
 * A horizontal track you can drag, flick, or step through with buttons.
 *
 * This was hand-rolled on `overflow-x-auto` plus CSS scroll snapping, and
 * dragging it felt awful. The reason is that `snap-mandatory` and a script
 * writing `scrollLeft` are fighting for the same value: every frame the drag
 * moved the track, the snap rule pulled it back toward the nearest slide, so
 * the motion arrived as a stutter rather than as movement. Throttling the
 * handler would not have helped, because the jitter was the browser
 * correcting the script rather than the script running too often.
 *
 * Embla owns the transform instead of the scroll position, so nothing
 * competes with it. It is also what shadcn's carousel is built on, and it
 * brings the parts that are genuinely tedious to get right: pointer and
 * touch unified, momentum after a flick, and a drag threshold that does not
 * swallow clicks on links inside a slide.
 */
export function DragTrack({ children, label, className = '', trackClassName = '' }: DragTrackProps) {
  const still = usePrefersReducedMotion()

  const [emblaRef, embla] = useEmblaCarousel({
    align: 'start',
    // Stops the last slide being dragged into empty space at the end.
    containScroll: 'trimSnaps',
    // Snapping to the nearest slide is the point, so dragFree stays off.
    dragFree: false,
    // Embla's units, not milliseconds. 0 makes a step arrive instantly,
    // which is what someone asking for reduced motion wants.
    duration: still ? 0 : 22,
  })

  // reInit fires when slides change or the container resizes, which is what
  // keeps these honest across breakpoints.
  const canPrev = useEmblaFlag(embla, readPrev)
  const canNext = useEmblaFlag(embla, readNext)

  const scrollable = canPrev || canNext

  return (
    <div className={className}>
      {/* Embla measures and clips this element, so a bleed margin belongs
          here rather than on the row inside it: on the row it would just be
          cropped by this overflow. */}
      <div ref={emblaRef} className={`overflow-hidden ${trackClassName}`}>
        <div
          className={`flex gap-6 ${scrollable ? 'cursor-grab active:cursor-grabbing' : ''}`}
          role="group"
          aria-label={label}
        >
          {children}
        </div>
      </div>

      {scrollable && (
        <div className="flex gap-2 mt-4">
          {([
            ['prev', () => embla?.scrollPrev(), !canPrev, ChevronLeft, 'Anterior'],
            ['next', () => embla?.scrollNext(), !canNext, ChevronRight, 'Seguinte'],
          ] as const).map(([key, go, disabled, Icon, aria]) => (
            <button
              key={key}
              type="button"
              onClick={go}
              disabled={disabled}
              aria-label={aria}
              className="w-9 h-9 flex items-center justify-center border border-ink text-ink transition-[background-color,color,opacity,scale] duration-150 hover:bg-ink hover:text-paper active:scale-[0.96] disabled:opacity-25 disabled:pointer-events-none"
            >
              <Icon size={15} strokeWidth={1.5} />
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
