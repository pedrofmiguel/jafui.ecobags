import { createClient } from '@/lib/supabase/server'
import { getT } from '@/lib/i18n/server'
import { mapsUrl } from '@/lib/maps'
import { ArrowUpRight } from 'lucide-react'
import type { StoreLocation } from '@/types'
import type { Metadata } from 'next'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT()
  return { title: t.meta.whereToFindTitle, description: t.meta.whereToFindDescription }
}
export const revalidate = 3600

/**
 * A list, not a map.
 *
 * The interactive map was the single heaviest thing on the site: mapbox-gl
 * plus its stylesheet, loaded so someone could read an address they were
 * always going to copy into their own maps app anyway.
 *
 * So the address is the link, and it goes straight to Google Maps. On a
 * phone that opens the Maps app at the place, which is what someone reading
 * this list is actually trying to reach.
 */
export default async function WhereToFindPage() {
  const supabase = await createClient()
  const t = await getT()
  const { data } = await supabase
    .from('store_locations')
    .select('*')
    .order('name')

  const stores: StoreLocation[] = data ?? []

  return (
    <div className="max-w-[1100px] mx-auto px-6 sm:px-8 pt-32 pb-28">

      <header className="rise max-w-[52ch] mb-16 sm:mb-20">
        <p className="text-[11px] text-ink-faint mb-4">{t.whereToFind.eyebrow}</p>
        <h1 className="text-[30px] sm:text-[40px] leading-[1.1] tracking-[-0.02em] text-ink">
          {t.whereToFind.title}
        </h1>
      </header>

      {stores.length === 0 ? (
        <p className="py-24 text-center text-[13px] text-ink-muted">{t.whereToFind.empty}</p>
      ) : (
        <div className="rise" style={{ animationDelay: '100ms' }}>
          {stores.map((store, i) => (
            <article
              key={store.id}
              className="grid grid-cols-12 gap-x-6 gap-y-2 py-8 border-t border-border"
            >
              <p className="col-span-12 sm:col-span-2 text-[15px] leading-none text-ink-faint tabular-nums">
                {String(i + 1).padStart(2, '0')}.
              </p>

              <div className="col-span-12 sm:col-span-5 sm:col-start-4">
                <h2 className="text-[15px] text-ink tracking-[-0.01em]">{store.name}</h2>
                {(() => {
                  const href = mapsUrl(store)
                  const address = (
                    <span className="whitespace-pre-line">{store.address}</span>
                  )
                  return href ? (
                    <a
                      href={href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group inline-flex items-start gap-1.5 text-[14px] text-ink-muted hover:text-ink leading-[1.6] mt-1 transition-colors duration-150"
                    >
                      {address}
                      <ArrowUpRight
                        size={13}
                        strokeWidth={1.5}
                        aria-hidden
                        className="mt-1 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity duration-150"
                      />
                    </a>
                  ) : (
                    <p className="text-[14px] text-ink-muted leading-[1.6] mt-1 whitespace-pre-line">
                      {store.address}
                    </p>
                  )
                })()}
              </div>

              {store.website && (
                <div className="col-span-12 sm:col-span-3 sm:col-start-10 sm:text-right">
                  <a
                    href={store.website}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[13px] text-ink-muted hover:text-ink transition-colors duration-150 break-words"
                  >
                    {store.website.replace(/^https?:\/\//, '').replace(/\/$/, '')}
                  </a>
                </div>
              )}
            </article>
          ))}
          <div className="border-t border-border" />
        </div>
      )}
    </div>
  )
}
