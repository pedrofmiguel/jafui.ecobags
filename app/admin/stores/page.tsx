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
        <h1 className="text-xl font-semibold text-[#0D0D0D]">Localizações</h1>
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
                <p className="text-[11px] text-gray-600 font-mono mt-0.5">
                  {s.lat.toFixed(5)}, {s.lng.toFixed(5)}
                </p>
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
