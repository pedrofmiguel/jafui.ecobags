'use client'

import { useSearchParams } from 'next/navigation'
import { ProductCard } from './ProductCard'
import { useT } from '@/components/i18n/I18nProvider'
import type { Product } from '@/types'

export interface FilterOption {
  slug: string
  name: string
}

interface ShopFiltersProps {
  products: Product[]
  /** Only tags something is filed under, so a choice always has a match. */
  tags: FilterOption[]
  /** The unfiltered Loja: the coleção rows, rendered on the server. */
  children: React.ReactNode
}

/**
 * The Loja's tag filter, over the coleção rows.
 *
 * With nothing chosen the page is the frame's stack of coleções. Choosing a
 * tag swaps it for one flat grid of matches, because a tag cuts across
 * coleções: matches from three coleções would otherwise be scattered through
 * three rows, each capped at a few pieces.
 *
 * The choice lives only in the URL, so opening a piece and coming back lands
 * on the same filter, and a filtered Loja can be linked. It is read back
 * through useSearchParams rather than copied into state: a copy came back
 * stale on Back, because the router restores the page it cached before the
 * filter changed while the address bar keeps the filter. replaceState rather
 * than pushState, so Back leaves the Loja instead of stepping through every
 * tag that was tried on the way.
 */
export function ShopFilters({ products, tags, children }: ShopFiltersProps) {
  const { t } = useT()
  const searchParams = useSearchParams()

  // A stale or hand-typed link falls back to the unfiltered Loja rather than
  // an empty grid.
  const raw = searchParams.get('tag')
  const tag = tags.some((o) => o.slug === raw) ? raw : null

  function update(next: string | null) {
    window.history.replaceState(null, '', next ? `?tag=${encodeURIComponent(next)}` : window.location.pathname)
  }

  if (tags.length === 0) return <>{children}</>

  const matches = tag ? products.filter((p) => (p.tags ?? []).some((pt) => pt.slug === tag)) : []

  // Plain type, not chips, as the filter this restores was: selection is
  // carried by ink and a rule under the word, the device the header uses for
  // the current page. Choosing the selected tag again clears it.
  const item = (active: boolean) =>
    `group relative text-[13px] leading-none pb-1 transition-[color,scale] duration-150 active:scale-[0.96] ${
      active ? 'text-ink' : 'text-ink-muted hover:text-ink'
    }`
  const rule = (active: boolean) =>
    `pointer-events-none absolute left-0 -bottom-px h-px w-full bg-current origin-left transition-transform duration-200 ease-[cubic-bezier(0.2,0,0,1)] motion-reduce:transition-none ${
      active ? 'scale-x-100' : 'scale-x-0 group-hover:scale-x-100'
    }`

  return (
    <>
      <div
        role="group"
        aria-label={t.shop.tags}
        className="rise pb-5 mb-12 sm:mb-16 border-b border-border flex flex-col sm:flex-row sm:items-baseline gap-x-6 gap-y-2.5"
      >
        <p className="text-[11px] text-ink-faint sm:w-14 flex-shrink-0">{t.shop.tags}</p>
        <div className="flex flex-wrap items-baseline gap-x-5 gap-y-2.5">
          <button
            type="button"
            onClick={() => update(null)}
            aria-pressed={tag === null}
            className={item(tag === null)}
          >
            {t.shop.all}
            <span aria-hidden className={rule(tag === null)} />
          </button>

          {tags.map((o) => (
            <button
              key={o.slug}
              type="button"
              onClick={() => update(tag === o.slug ? null : o.slug)}
              aria-pressed={tag === o.slug}
              className={item(tag === o.slug)}
            >
              {o.name}
              <span aria-hidden className={rule(tag === o.slug)} />
            </button>
          ))}
        </div>
      </div>

      {!tag ? (
        children
      ) : (
        // Keyed by the tag so each new result set rises in rather than
        // swapping under the cursor.
        <section key={tag} className="rise">
          <div className="flex items-baseline justify-between gap-6 mb-8">
            <p className="text-[11px] text-ink-faint tabular-nums">
              {String(matches.length).padStart(2, '0')}{' '}
              {matches.length === 1 ? t.shop.oneProduct : t.shop.manyProducts}
            </p>
            <button
              type="button"
              onClick={() => update(null)}
              className="text-[12px] text-ink-muted hover:text-ink transition-[color,scale] duration-150 active:scale-[0.96]"
            >
              {t.shop.clearFilters}
            </button>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-x-5 gap-y-10">
            {matches.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}
    </>
  )
}
