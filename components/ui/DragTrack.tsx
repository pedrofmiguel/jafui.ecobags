'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'

interface DragTrackProps {
  children: React.ReactNode
  /** Accessible name for the group, e.g. the section's heading. */
  label: string
  className?: string
  trackClassName?: string
}

/**
 * A horizontal track you can drag, scroll, or step through with buttons.
 *
 * `overflow-x-auto` alone is not a slider. It gives touch and trackpad
 * gestures and nothing else: browsers do not implement click-and-drag
 * scrolling, so with the scrollbar hidden a mouse user has no way to move it
 * and no sign that it moves at all. Hence the pointer handlers and the
 * arrows, which are also the only affordance that shows up in a screenshot.
 *
 * Scroll snapping is left to CSS. The buttons step by the first child's
 * width so a step always lands on a slide, whatever the breakpoint sizes
 * them to.
 */
export function DragTrack({ children, label, className = '', trackClassName = '' }: DragTrackProps) {
  const ref = useRef<HTMLDivElement>(null)
  const [atStart, setAtStart] = useState(true)
  const [atEnd, setAtEnd] = useState(true)
  const [dragging, setDragging] = useState(false)

  // Drag bookkeeping lives in a ref: it changes on every pointermove and
  // would re-render the whole track on each frame as state.
  const drag = useRef({ active: false, startX: 0, startLeft: 0, moved: 0 })

  const measure = useCallback(() => {
    const el = ref.current
    if (!el) return
    const max = el.scrollWidth - el.clientWidth
    setAtStart(el.scrollLeft <= 1)
    // 1px of slack: fractional widths mean scrollLeft rarely equals max.
    setAtEnd(el.scrollLeft >= max - 1)
  }, [])

  useEffect(() => {
    const el = ref.current
    if (!el) return
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(el)
    return () => observer.disconnect()
  }, [measure])

  function step(direction: 1 | -1) {
    const el = ref.current
    if (!el) return
    const first = el.firstElementChild as HTMLElement | null
    const by = first ? first.offsetWidth + 24 : el.clientWidth * 0.8
    el.scrollBy({ left: by * direction, behavior: 'smooth' })
  }

  function onPointerDown(e: React.PointerEvent<HTMLDivElement>) {
    // Touch already scrolls natively; hijacking it would fight the browser.
    if (e.pointerType === 'touch') return
    const el = ref.current
    if (!el) return
    drag.current = { active: true, startX: e.clientX, startLeft: el.scrollLeft, moved: 0 }
    setDragging(true)
    el.setPointerCapture(e.pointerId)
  }

  function onPointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (!drag.current.active) return
    const el = ref.current
    if (!el) return
    const dx = e.clientX - drag.current.startX
    drag.current.moved = Math.max(drag.current.moved, Math.abs(dx))
    el.scrollLeft = drag.current.startLeft - dx
  }

  function endDrag(e: React.PointerEvent<HTMLDivElement>) {
    if (!drag.current.active) return
    drag.current.active = false
    setDragging(false)
    ref.current?.releasePointerCapture(e.pointerId)
  }

  /**
   * Swallows the click that ends a drag.
   *
   * Without this, dragging across a slide that happens to be a link would
   * also follow it on release. Only a real drag is suppressed, so a plain
   * click still works.
   */
  function onClickCapture(e: React.MouseEvent) {
    if (drag.current.moved > 6) {
      e.preventDefault()
      e.stopPropagation()
    }
    drag.current.moved = 0
  }

  const canScroll = !(atStart && atEnd)

  return (
    <div className={`relative ${className}`}>
      <div
        ref={ref}
        onScroll={measure}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onClickCapture={onClickCapture}
        role="group"
        aria-label={label}
        tabIndex={0}
        className={`flex gap-6 overflow-x-auto snap-x snap-mandatory pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden focus-visible:outline-1 focus-visible:outline-offset-4 focus-visible:outline-ink ${
          canScroll ? (dragging ? 'cursor-grabbing' : 'cursor-grab') : ''
        } ${dragging ? 'select-none [&_img]:pointer-events-none' : ''} ${trackClassName}`}
      >
        {children}
      </div>

      {canScroll && (
        <div className="flex gap-2 mt-4">
          {([
            ['prev', -1, atStart, ChevronLeft, 'Anterior'],
            ['next', 1, atEnd, ChevronRight, 'Seguinte'],
          ] as const).map(([key, dir, disabled, Icon, aria]) => (
            <button
              key={key}
              type="button"
              onClick={() => step(dir)}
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
