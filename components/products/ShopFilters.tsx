'use client'

import { useSearchParams } from 'next/navigation'
import { ProductCard } from './ProductCard'
import { useT } from '@/components/i18n/I18nProvider'
import type { Product } from '@/types'

export interface FilterOption {
  slug: string
  name: string
}

/** A product as the filters see it: its tags, plus every type it is sold as. */
export type FilterableProduct = Product & { typeSlugs: string[] }

interface ShopFiltersProps {
  products: FilterableProduct[]
  types: FilterOption[]
  tags: FilterOption[]
  /** The unfiltered Loja: the coleção rows, rendered on the server. */
  children: React.ReactNode
}

/**
 * The Loja's two filters, Tipo de Produto and tags, over the coleção rows.
 *
 * With nothing chosen the page is the frame's stack of coleções. Choosing
 * either filter swaps it for one flat grid of matches, because a type cuts
 * across coleções: Estojos from three coleções would otherwise be scattered
 * through three rows, each capped at a few pieces.
 *
 * The choice lives only in the URL, so opening a piece and coming back lands
 * on the same filter, and a filtered Loja can be linked. It is read back
 * through useSearchParams rather than copied into state: a copy came back
 * stale on Back, because the router restores the page it cached before the
 * filter changed while the address bar keeps the filter. replaceState rather
 * than pushState, so Back leaves the Loja instead of stepping through every
 * filter that was tried on the way.
 */
export function ShopFilters({ products, types, tags, children }: ShopFiltersProps) {
  const { t } = useT()
  const searchParams = useSearchParams()

  // A stale or hand-typed link falls back to the unfiltered Loja rather than
  // an empty grid.
  const rawType = searchParams.get('tipo')
  const rawTag = searchParams.get('tag')
  const type = types.some((o) => o.slug === rawType) ? rawType : null
  const tag = tags.some((o) => o.slug === rawTag) ? rawTag : null

  function update(nextType: string | null, nextTag: string | null) {
    const params = new URLSearchParams()
    if (nextType) params.set('tipo', nextType)
    if (nextTag) params.set('tag', nextTag)
    const query = params.toString()
    window.history.replaceState(null, '', query ? `?${query}` : window.location.pathname)
  }

  const filtering = type !== null || tag !== null
  const matches = filtering
    ? products.filter(
        (p) =>
          (!type || p.typeSlugs.includes(type)) &&
          (!tag || (p.tags ?? []).some((pt) => pt.slug === tag))
      )
    : []

  if (types.length === 0 && tags.length === 0) return <>{children}</>

  return (
    <>
      <div className="rise pb-5 mb-12 sm:mb-16 border-b border-border space-y-3">
        <FilterRow
          label={t.shop.productTypes}
          allLabel={t.shop.all}
          options={types}
          selected={type}
          onChange={(slug) => update(slug, tag)}
        />
        <FilterRow
          label={t.shop.tags}
          allLabel={t.shop.all}
          options={tags}
          selected={tag}
          onChange={(slug) => update(type, slug)}
        />
      </div>

      {!filtering ? (
        children
      ) : (
        // Keyed by the choice so each new result set rises in rather than
        // swapping under the cursor.
        <section key={`${type}|${tag}`} className="rise">
          <div className="flex items-baseline justify-between gap-6 mb-8">
            <p className="text-[11px] text-ink-faint tabular-nums">
              {String(matches.length).padStart(2, '0')}{' '}
              {matches.length === 1 ? t.shop.oneProduct : t.shop.manyProducts}
            </p>
            <button
              type="button"
              onClick={() => update(null, null)}
              className="text-[12px] text-ink-muted hover:text-ink transition-[color,scale] duration-150 active:scale-[0.96]"
            >
              {t.shop.clearFilters}
            </button>
          </div>

          {matches.length === 0 ? (
            <p className="py-24 text-center text-[13px] text-ink-muted">{t.shop.noResults}</p>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-x-5 gap-y-10">
              {matches.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          )}
        </section>
      )}
    </>
  )
}

interface FilterRowProps {
  label: string
  allLabel: string
  options: FilterOption[]
  selected: string | null
  onChange: (slug: string | null) => void
}

/**
 * Plain type, not chips, as the filter it restores was: selection is carried
 * by ink and a rule under the word, the device the header uses for the
 * current page. Choosing the selected option again clears it.
 */
function FilterRow({ label, allLabel, options, selected, onChange }: FilterRowProps) {
  if (options.length === 0) return null

  const item = (active: boolean) =>
    `group relative text-[13px] leading-none pb-1 transition-[color,scale] duration-150 active:scale-[0.96] ${
      active ? 'text-ink' : 'text-ink-muted hover:text-ink'
    }`

  const rule = (active: boolean) =>
    `pointer-events-none absolute left-0 -bottom-px h-px w-full bg-current origin-left transition-transform duration-200 ease-[cubic-bezier(0.2,0,0,1)] motion-reduce:transition-none ${
      active ? 'scale-x-100' : 'scale-x-0 group-hover:scale-x-100'
    }`

  return (
    <div role="group" aria-label={label} className="flex flex-col sm:flex-row sm:items-baseline gap-x-6 gap-y-2.5">
      <p className="text-[11px] text-ink-faint sm:w-14 flex-shrink-0">{label}</p>
      <div className="flex flex-wrap items-baseline gap-x-5 gap-y-2.5">
        <button
          type="button"
          onClick={() => onChange(null)}
          aria-pressed={selected === null}
          className={item(selected === null)}
        >
          {allLabel}
          <span aria-hidden className={rule(selected === null)} />
        </button>

        {options.map((o) => (
          <button
            key={o.slug}
            type="button"
            onClick={() => onChange(selected === o.slug ? null : o.slug)}
            aria-pressed={selected === o.slug}
            className={item(selected === o.slug)}
          >
            {o.name}
            <span aria-hidden className={rule(selected === o.slug)} />
          </button>
        ))}
      </div>
    </div>
  )
}
