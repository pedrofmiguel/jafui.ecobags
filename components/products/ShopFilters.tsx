'use client'

import { useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { Search, X } from 'lucide-react'
import { ProductCard } from './ProductCard'
import { useT } from '@/components/i18n/I18nProvider'
import type { Product } from '@/types'

export interface FilterOption {
  slug: string
  /** In the site's language. */
  name: string
  /** The Portuguese name, which the search also finds on the English site. */
  alsoKnownAs?: string
}

/** A product as the filter sees it, with every type it is sold as. */
export type FilterableProduct = Product & { typeSlugs: string[] }

interface ShopFiltersProps {
  products: FilterableProduct[]
  /** Only types something is sold as, so a choice always has a match. */
  types: FilterOption[]
  /** The unfiltered Loja: the coleção rows, rendered on the server. */
  children: React.ReactNode
}

/** Lower case and without accents, so "necessaire" finds "Nécessaire" and "oculos" finds "Óculos". */
function fold(text: string) {
  return text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
}

/**
 * The Loja's search field and Tipo de Produto filter, over the coleção rows.
 *
 * With nothing typed or chosen the page is the frame's stack of coleções.
 * Typing or choosing a type swaps it for one flat grid of matches, because
 * both cut across coleções: Estojos from three coleções would otherwise be
 * scattered through three rows, each capped at a few pieces.
 *
 * The search matches every word typed against the piece's name and the
 * names of the types it is sold as, ignoring accents and capitals. The whole
 * catalogue is already on the page, so it filters as you type with no
 * request to the server.
 *
 * Both live in the URL (?q= and ?tipo=), so opening a piece and coming back
 * lands on the same results, and a filtered Loja can be linked. The type is
 * read back through useSearchParams rather than copied into state: a copy
 * came back stale on Back, because the router restores the page it cached
 * before the filter changed while the address bar keeps the filter. The
 * search text is the one exception, held in state while typing so the field
 * never lags behind the keys, and written to the URL as it changes.
 * replaceState rather than pushState, so Back leaves the Loja instead of
 * stepping through every search and type that was tried on the way.
 *
 * A link can choose several types at once (?tipo=estojo,carteira): the Sobre
 * page's O Que Criamos cards do, where one piece of the list covers more than
 * one type. The buttons here still choose one at a time.
 */
export function ShopFilters({ products, types, children }: ShopFiltersProps) {
  const { t } = useT()
  const searchParams = useSearchParams()
  const [query, setQuery] = useState(() => searchParams.get('q') ?? '')

  // A stale or hand-typed link, or an old ?tag= one, falls back to the
  // unfiltered Loja rather than an empty grid; a type in it that is gone, or
  // has nothing for sale, is simply dropped.
  const raw = (searchParams.get('tipo') ?? '').split(',')
  const chosen = types.filter((o) => raw.includes(o.slug)).map((o) => o.slug)
  const chosenKey = chosen.join(',')

  // On a phone the types are one sideways line, so a type chosen off screen
  // (a link from Sobre, or Back from a piece) is brought into view. Only the
  // line moves, never the page.
  const typeRow = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const row = typeRow.current
    const on = row?.querySelector<HTMLElement>('[aria-pressed="true"]')
    if (!row || !on || row.scrollWidth <= row.clientWidth) return
    // Where the type sits along the whole line, whatever it is scrolled to.
    const left = on.getBoundingClientRect().left - row.getBoundingClientRect().left + row.scrollLeft
    if (left < row.scrollLeft || left + on.offsetWidth > row.scrollLeft + row.clientWidth - 48) {
      row.scrollLeft = Math.max(0, left - 24)
    }
  }, [chosenKey])

  function writeUrl(next: { tipo?: string | null; q?: string }) {
    const params = new URLSearchParams()
    const tipo = next.tipo === undefined ? chosen.join(',') : next.tipo
    const q = (next.q === undefined ? query : next.q).trim()
    if (tipo) params.set('tipo', tipo)
    if (q) params.set('q', q)
    const search = params.toString()
    window.history.replaceState(null, '', search ? `?${search}` : window.location.pathname)
  }

  function onType(value: string) {
    setQuery(value)
    writeUrl({ q: value })
  }

  // Choosing the one type already chosen clears it; any other choice is that type alone.
  const choose = (slug: string) => writeUrl({ tipo: chosen.length === 1 && chosen[0] === slug ? null : slug })

  const words = fold(query).split(/\s+/).filter(Boolean)
  // Both names of each type, so "estojo" finds Pencil cases on the English site too.
  const typeNames = new Map(types.map((o) => [o.slug, [o.name, o.alsoKnownAs ?? ''].join(' ')]))
  const searching = words.length > 0
  const filtering = searching || chosen.length > 0

  const matches = filtering
    ? products.filter((p) => {
        if (chosen.length && !p.typeSlugs.some((s) => chosen.includes(s))) return false
        if (!searching) return true
        const haystack = fold([p.name, p.name_en ?? '', ...p.typeSlugs.map((s) => typeNames.get(s) ?? '')].join(' '))
        return words.every((w) => haystack.includes(w))
      })
    : []
  const key = `${chosen.join(',')}|${words.join(' ')}`

  // Plain type, not chips: selection is carried by ink and a rule under the
  // word, the device the header uses for the current page. Choosing the
  // selected type again clears it. On a phone each is 44px tall to the
  // finger; the rule stays under the word.
  const item = (active: boolean) =>
    `group shrink-0 inline-flex items-center min-h-11 sm:min-h-0 sm:py-2 whitespace-nowrap text-[13px] leading-none transition-[color,scale] duration-150 active:scale-[0.96] ${
      active ? 'text-ink' : 'text-ink-muted hover:text-ink'
    }`
  const rule = (active: boolean) =>
    `pointer-events-none absolute left-0 -bottom-1 h-px w-full bg-current origin-left transition-transform duration-200 ease-[cubic-bezier(0.2,0,0,1)] motion-reduce:transition-none ${
      active ? 'scale-x-100' : 'scale-x-0 group-hover:scale-x-100'
    }`

  return (
    <>
      <div className="rise mb-12 sm:mb-16 border-b border-border">
        <div role="search" className="relative max-w-md mb-4">
          <label htmlFor="shop-search" className="sr-only">
            {t.shop.search}
          </label>
          <Search
            size={16}
            strokeWidth={1.5}
            aria-hidden
            className="absolute left-0 top-1/2 -translate-y-1/2 text-ink-muted pointer-events-none"
          />
          <input
            id="shop-search"
            type="search"
            value={query}
            onChange={(e) => onType(e.target.value)}
            placeholder={t.shop.search}
            autoComplete="off"
            enterKeyHint="search"
            // 16px, so a phone does not zoom in on focus.
            className="w-full h-11 pl-7 pr-10 bg-transparent border-0 border-b border-border focus:border-ink text-[16px] text-ink placeholder:text-ink-muted outline-none transition-colors duration-150 [&::-webkit-search-cancel-button]:hidden"
          />
          {query && (
            <button
              type="button"
              onClick={() => onType('')}
              aria-label={t.shop.clearSearch}
              className="absolute right-0 top-1/2 -translate-y-1/2 -mr-3 grid place-items-center size-11 text-ink-muted hover:text-ink transition-colors duration-150"
            >
              <X size={15} strokeWidth={1.5} />
            </button>
          )}
        </div>

        {/* On a phone the types are one line beside the label, swiped
            sideways and fading out at the screen's edge to say there are
            more: wrapped, seventeen of them took six lines, half the screen,
            before the first piece. From sm up they wrap as before. */}
        {types.length > 0 && (
          <div
            role="group"
            aria-label={t.shop.productTypes}
            className="pb-1 sm:pb-3 flex flex-row items-center sm:items-baseline gap-x-4 sm:gap-x-6"
          >
            <p className="text-[12px] text-ink-muted sm:w-14 flex-shrink-0 py-2">{t.shop.productTypes}</p>
            <div
              ref={typeRow}
              className="min-w-0 flex-1 flex flex-nowrap sm:flex-wrap items-center sm:items-baseline gap-x-5 overflow-x-auto sm:overflow-visible overscroll-x-contain scrollbar-none -mr-6 pr-14 sm:mr-0 sm:pr-0 [mask-image:linear-gradient(to_right,black_calc(100%-3rem),transparent)] sm:[mask-image:none]"
            >
              <button
                type="button"
                onClick={() => writeUrl({ tipo: null })}
                aria-pressed={chosen.length === 0}
                className={item(chosen.length === 0)}
              >
                <span className="relative">
                  {t.shop.all}
                  <span aria-hidden className={rule(chosen.length === 0)} />
                </span>
              </button>

              {types.map((o) => (
                <button
                  key={o.slug}
                  type="button"
                  onClick={() => choose(o.slug)}
                  aria-pressed={chosen.includes(o.slug)}
                  className={item(chosen.includes(o.slug))}
                >
                  <span className="relative">
                    {o.name}
                    <span aria-hidden className={rule(chosen.includes(o.slug))} />
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {!filtering ? (
        children
      ) : (
        // Keyed by the choice so each new result set rises in rather than
        // swapping under the cursor.
        <section key={key} className="rise" aria-live="polite">
          <div className="flex items-baseline justify-between gap-6 mb-8">
            <p className="text-[12px] text-ink-muted tabular-nums">
              {String(matches.length).padStart(2, '0')}{' '}
              {matches.length === 1 ? t.shop.oneProduct : t.shop.manyProducts}
            </p>
            <button
              type="button"
              onClick={() => {
                setQuery('')
                writeUrl({ tipo: null, q: '' })
              }}
              className="py-2 text-[13px] text-ink-muted hover:text-ink transition-[color,scale] duration-150 active:scale-[0.96]"
            >
              {t.shop.clearFilters}
            </button>
          </div>

          {matches.length === 0 ? (
            <p className="py-24 text-center text-[14px] text-ink-muted">{t.shop.noResults}</p>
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
