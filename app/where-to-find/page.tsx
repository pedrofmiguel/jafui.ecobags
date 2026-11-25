import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { getSiteCopy, getT } from '@/lib/i18n/server'
import { MarketsPoster } from '@/components/where/MarketsPoster'
import { isMapsLink, mapsUrl } from '@/lib/maps'
import { ArrowUpRight } from 'lucide-react'
import type { StoreLocation } from '@/types'
import type { Metadata } from 'next'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT()
  return { title: t.meta.whereToFindTitle, description: t.meta.whereToFindDescription }
}
export const revalidate = 3600

const SECTION_TITLE = 'mb-6 sm:mb-8 text-[20px] sm:text-[24px] leading-[1.2] tracking-[-0.01em] text-ink'

/** An address without any line that is a link: some were pasted with the Maps URL in them. */
function plainAddress(address: string) {
  return address
    .split('\n')
    .filter((line) => !/^\s*https?:\/\//i.test(line))
    .join('\n')
    .trim()
}

/**
 * A list, not a map.
 *
 * The interactive map was the single heaviest thing on the site: mapbox-gl
 * plus its stylesheet, loaded so someone could read an address they were
 * always going to copy into their own maps app anyway.
 *
 * Each place has its address as plain text and one "Ver no mapa" link,
 * which opens Google Maps (the Maps app, on a phone). A website that is
 * itself a Google Maps link is not printed again: that was a second Maps
 * link, spelled out as a raw URL over several lines. The page ends with the
 * way to the online Loja, for anyone who cannot get to a market.
 *
 * Above the list, when she has put one up in Localizações: the month's
 * markets, as the image she posts on Instagram. The list is then the shops
 * that resell her pieces, under a title of its own.
 */
export default async function WhereToFindPage() {
  const supabase = await createClient()
  const [t, copy, { data }] = await Promise.all([
    getT(),
    getSiteCopy(),
    supabase.from('store_locations').select('*').order('name'),
  ])

  const stores: StoreLocation[] = data ?? []
  const markets = copy?.pt?.markets

  return (
    <div className="max-w-[1100px] mx-auto px-6 sm:px-8 pt-32 pb-28">

      <header className="rise max-w-[52ch] mb-16 sm:mb-20">
        <p className="text-[11px] text-ink-faint mb-4">{t.whereToFind.eyebrow}</p>
        <h1 className="text-[30px] sm:text-[40px] leading-[1.1] tracking-[-0.02em] text-ink">
          {t.whereToFind.title}
        </h1>
      </header>

      {markets?.image && (
        <section className="rise mb-20 sm:mb-28" aria-labelledby="mercados">
          <h2 id="mercados" className={SECTION_TITLE}>
            {t.whereToFind.marketsTitle}
          </h2>
          <MarketsPoster
            src={markets.image}
            // Saved with the image; an Instagram portrait post until then.
            width={markets.width ?? 1080}
            height={markets.height ?? 1350}
            alt={t.whereToFind.marketsTitle}
            openLabel={t.whereToFind.marketsOpen}
          />
        </section>
      )}

      <h2 className={`rise ${SECTION_TITLE}`} style={{ animationDelay: '60ms' }}>
        {t.whereToFind.storesTitle}
      </h2>

      {stores.length === 0 ? (
        <p className="py-24 text-center text-[13px] text-ink-muted">{t.whereToFind.empty}</p>
      ) : (
        <div className="rise" style={{ animationDelay: '100ms' }}>
          {stores.map((store, i) => {
            const address = plainAddress(store.address ?? '')
            const map = mapsUrl({ ...store, address })
            const website = store.website && !isMapsLink(store.website) ? store.website : null
            return (
              <article
                key={store.id}
                className="grid grid-cols-12 gap-x-6 gap-y-2 py-8 border-t border-border"
              >
                <p className="col-span-12 sm:col-span-2 text-[15px] leading-none text-ink-faint tabular-nums">
                  {String(i + 1).padStart(2, '0')}.
                </p>

                <div className="col-span-12 sm:col-span-5 sm:col-start-4">
                  <h2 className="text-[15px] text-ink tracking-[-0.01em]">{store.name}</h2>
                  {address && (
                    <p className="text-[14px] text-ink-muted leading-[1.6] mt-1 whitespace-pre-line">{address}</p>
                  )}
                  {map && (
                    <a
                      href={map}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group mt-2 inline-flex items-center gap-1.5 py-1.5 text-[13px] text-ink underline underline-offset-4 hover:text-ink-muted transition-colors duration-150"
                    >
                      {t.whereToFind.viewMap}
                      <ArrowUpRight size={13} strokeWidth={1.5} aria-hidden />
                    </a>
                  )}
                </div>

                {website && (
                  <div className="col-span-12 sm:col-span-3 sm:col-start-10 sm:text-right">
                    <a
                      href={website}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[13px] text-ink-muted hover:text-ink transition-colors duration-150 break-words"
                    >
                      {website.replace(/^https?:\/\//, '').replace(/^www\./, '').replace(/\/$/, '')}
                    </a>
                  </div>
                )}
              </article>
            )
          })}
          <div className="border-t border-border" />
        </div>
      )}

      <div className="mt-16 sm:mt-20 max-w-[52ch]">
        <p className="text-[14px] text-ink-muted leading-[1.6] mb-6">{t.whereToFind.shopNote}</p>
        <Link
          href="/products"
          className="inline-block border border-ink text-ink text-[13px] px-10 py-3.5 transition-[background-color,color,scale] duration-150 hover:bg-ink hover:text-paper active:scale-[0.96]"
        >
          {t.whereToFind.shopLink}
        </Link>
      </div>
    </div>
  )
}
