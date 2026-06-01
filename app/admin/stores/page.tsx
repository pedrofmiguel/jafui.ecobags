import { createClient } from '@/lib/supabase/server'
import Link from 'next/link'
import { DeleteStoreButton } from './DeleteStoreButton'

export default async function AdminStoresPage() {
  const supabase = await createClient()
  const { data: stores } = await supabase
    .from('store_locations')
    .select('*')
    .order('name')

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-2xl font-light tracking-[0.1em] uppercase text-ink">Localizações</h1>
        <Link
          href="/admin/stores/new"
          className="bg-ink text-[#F7F3EE] text-xs tracking-widest uppercase px-5 py-3 hover:bg-[#8C7D67] transition-colors"
        >
          + Nova Localização
        </Link>
      </div>

      {!stores || stores.length === 0 ? (
        <p className="text-sm text-[#8C7D67]">Ainda sem localizações.</p>
      ) : (
        <div className="space-y-3">
          {stores.map((s) => (
            <div key={s.id} className="bg-[#D5C5B0] p-4 flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-ink">{s.name}</p>
                <p className="text-xs text-[#8C7D67] mt-0.5">{s.address}</p>
                <p className="text-[10px] text-[#A89880] mt-0.5">
                  {s.lat.toFixed(5)}, {s.lng.toFixed(5)}
                </p>
              </div>
              <div className="flex items-center gap-4">
                <Link
                  href={`/admin/stores/${s.id}`}
                  className="text-[10px] tracking-widest uppercase text-ink hover:text-[#8C7D67] transition-colors"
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
