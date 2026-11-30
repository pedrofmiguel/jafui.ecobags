'use client'

import { useEffect, useId, useRef, useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { useT } from '@/components/i18n/I18nProvider'

/** How many lines show before "Ver mais". */
const LINES = 4

/**
 * Cut to LINES lines with the last one fading out, rather than an ellipsis:
 * her paragraphs are split by blank lines, and when the cut fell on one the
 * ellipsis stood alone on an empty line. In lh, the paragraph's own line
 * height, so it holds at every size. A browser without lh shows it whole.
 */
const CUT: React.CSSProperties = {
  maxHeight: `${LINES}lh`,
  overflow: 'hidden',
  maskImage: 'linear-gradient(to bottom, #000 calc(100% - 1lh), transparent)',
  WebkitMaskImage: 'linear-gradient(to bottom, #000 calc(100% - 1lh), transparent)',
}

/**
 * A coleção's description on the Loja and the front page, cut to its first
 * lines with "Ver mais" to open the rest in place, and "Ver menos" to close
 * it again. Her descriptions run to several paragraphs, which pushed the
 * coleção's pieces well down the screen (client, 30 Nov 2026). The coleção's
 * own page shows it whole.
 *
 * Whether it runs over is measured on screen, so it holds for any width and
 * any text. Until then it is guessed from the length, the same on the server
 * and in the browser, so a long one arrives with its button already there.
 */
export function CollectionDescription({
  text,
  className,
  buttonClassName,
}: {
  text: string
  /** The paragraph's type and colour. */
  className: string
  /** The button's colour, for the ground it sits on. */
  buttonClassName: string
}) {
  const { t } = useT()
  const id = useId()
  const paragraph = useRef<HTMLParagraphElement>(null)
  const [open, setOpen] = useState(false)
  const [long, setLong] = useState(() => text.length > 280 || text.split('\n').length > LINES)

  // Measured while cut: anything hidden means there is more to read. The
  // observer reports once when it starts, then whenever the width changes.
  useEffect(() => {
    const p = paragraph.current
    if (!p || open) return
    const observer = new ResizeObserver(() => setLong(p.scrollHeight > p.clientHeight + 1))
    observer.observe(p)
    return () => observer.disconnect()
  }, [open, text])

  return (
    <>
      <p ref={paragraph} id={id} className={`${className} whitespace-pre-line`} style={open ? undefined : CUT}>
        {text}
      </p>
      {long && (
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          aria-controls={id}
          className={`group mt-1 inline-flex items-center gap-1.5 min-h-11 text-[14px] sm:text-[15px] underline decoration-1 underline-offset-[5px] transition-opacity duration-150 hover:opacity-70 ${buttonClassName}`}
        >
          {open ? t.shop.readLess : t.shop.readMore}
          <ChevronDown
            size={15}
            strokeWidth={1.5}
            aria-hidden
            className={`transition-transform duration-200 ease-out motion-reduce:transition-none ${open ? 'rotate-180' : ''}`}
          />
        </button>
      )}
    </>
  )
}
