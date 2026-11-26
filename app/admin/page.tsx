import { createClient } from '@/lib/supabase/server'
import Link from 'next/link'
import { getStaffRole } from '@/lib/admin-auth'
import { AutoRefresh } from './AutoRefresh'

export default async function AdminDashboard() {
  const supabase = await createClient()
  // Orders are for admins only: an editor's Painel has no orders card.
  const admin = (await getStaffRole()) === 'admin'

  const [
    { count: productCount },
    { count: storeCount },
    { count: tagCount },
    { count: pendingCount },
  ] = await Promise.all([
    supabase.from('products').select('*', { count: 'exact', head: true }),
    supabase.from('store_locations').select('*', { count: 'exact', head: true }),
    supabase.from('tags').select('*', { count: 'exact', head: true }),
    admin
      ? supabase.from('orders').select('*', { count: 'exact', head: true }).eq('status', 'pending_approval')
      : Promise.resolve({ count: 0 }),
  ])

  const stats = [
    ...(admin
      ? [
          {
            label: 'Pendentes',
            count: pendingCount ?? 0,
            href: '/admin/orders?status=pending_approval',
            urgent: (pendingCount ?? 0) > 0,
          },
        ]
      : []),
    { label: 'Produtos', count: productCount ?? 0, href: '/admin/products', urgent: false },
    { label: 'Localizações', count: storeCount ?? 0, href: '/admin/stores', urgent: false },
    { label: 'Tags', count: tagCount ?? 0, href: '/admin/tags', urgent: false },
  ]

  return (
    <div>
      <AutoRefresh />
      <h1 className="text-xl font-semibold text-[#0D0D0D] mb-8">Painel</h1>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-10">
        {stats.map((s) => (
          <Link
            key={s.label}
            href={s.href}
            className={`bg-white border rounded-sm p-5 hover:shadow-sm transition-shadow ${
              s.urgent ? 'border-amber-300' : 'border-gray-200'
            }`}
          >
            <p className={`text-4xl font-bold tabular-nums ${s.urgent ? 'text-amber-600' : 'text-[#0D0D0D]'}`}>
              {s.count}
            </p>
            <p className={`text-[11px] tracking-widest uppercase mt-2 ${s.urgent ? 'text-amber-500' : 'text-gray-600'}`}>
              {s.label}
            </p>
          </Link>
        ))}
      </div>

      <div className="flex flex-wrap gap-3">
        <Link
          href="/admin/products/new"
          className="inline-block bg-[#0D0D0D] text-white text-xs tracking-widest uppercase px-5 py-3 hover:bg-gray-800 transition-colors"
        >
          + Novo Produto
        </Link>
        <Link
          href="/admin/stores/new"
          className="inline-block border border-gray-300 text-[#0D0D0D] text-xs tracking-widest uppercase px-5 py-3 hover:border-[#0D0D0D] transition-colors"
        >
          + Nova Localização
        </Link>
      </div>
    </div>
  )
}
