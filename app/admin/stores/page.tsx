import { createClient } from '@/lib/supabase/server'
import Link from 'next/link'
import { DeleteStoreButton } from './DeleteStoreButton'
import { MarketsImage } from './MarketsImage'
import { MarketDays } from './MarketDays'
import { normaliseCopy } from '@/lib/copy'
import { marketDaysFrom } from '@/lib/market-days'

export default async function AdminStoresPage() {
  const supabase = await createClient()
  const [{ data: stores }, { data: settings }] = await Promise.all([
    supabase.from('store_locations').select('*').order('name'),
    supabase.from('site_settings').select('copy').eq('id', 1).single(),
  ])
  const copy = normaliseCopy(settings?.copy)
  const markets = copy.pt?.markets ?? null

  return (
    <div>
      <h1 className="text-xl font-semibold text-[#0D0D0D] mb-8">Localizações</h1>

      <MarketsImage initial={markets} />
      <MarketDays initial={marketDaysFrom(copy)} />

      {/* The list is the site's «Lojas de revenda». */}
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="text-base font-semibold text-[#0D0D0D]">Lojas de revenda</h2>
          <p className="text-[13px] text-gray-600">A lista em Onde Estamos, por baixo dos mercados do mês.</p>
        </div>
        <Link
          href="/admin/stores/new"
          className="bg-[#0D0D0D] text-white text-xs tracking-widest uppercase px-5 py-3 hover:bg-gray-800 transition-colors"
        >
          + Nova Localização
        </Link>
      </div>

      {!stores || stores.length === 0 ? (
        <p className="text-sm text-gray-600 py-8">Ainda sem localizações.</p>
      ) : (
        <div className="space-y-2">
          {stores.map((s) => (
            <div key={s.id} className="bg-white border border-gray-200 rounded-sm p-4 flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-[#0D0D0D]">{s.name}</p>
                <p className="text-xs text-gray-500 mt-0.5">{s.address}</p>
                {/* What "Ver no mapa" searches for. Coordinates have been
                    optional since places are found by name (2026-10-03), and
                    reading them unchecked took the whole page down as soon as
                    one place had none; they show only for an older place
                    that has them and no search. */}
                {s.maps_query?.trim() ? (
                  <p className="text-[11px] text-gray-600 mt-0.5">Mapa: {s.maps_query}</p>
                ) : typeof s.lat === 'number' && typeof s.lng === 'number' ? (
                  <p className="text-[11px] text-gray-600 font-mono mt-0.5">
                    {s.lat.toFixed(5)}, {s.lng.toFixed(5)}
                  </p>
                ) : null}
              </div>
              <div className="flex items-center gap-5">
                <Link
                  href={`/admin/stores/${s.id}`}
                  className="text-[11px] font-bold uppercase tracking-wide text-gray-600 hover:text-[#0D0D0D] transition-colors"
                >
                  Editar
                </Link>
                <DeleteStoreButton id={s.id} name={s.name} />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
