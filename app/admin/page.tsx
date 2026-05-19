import { createClient } from '@/lib/supabase/server'
import Link from 'next/link'

export default async function AdminDashboard() {
  const supabase = await createClient()

  const [{ count: productCount }, { count: storeCount }, { count: tagCount }] = await Promise.all([
    supabase.from('products').select('*', { count: 'exact', head: true }),
    supabase.from('store_locations').select('*', { count: 'exact', head: true }),
    supabase.from('tags').select('*', { count: 'exact', head: true }),
  ])

  const stats = [
    { label: 'Products', count: productCount ?? 0, href: '/admin/products' },
    { label: 'Store Locations', count: storeCount ?? 0, href: '/admin/stores' },
    { label: 'Tags', count: tagCount ?? 0, href: '/admin/tags' },
  ]

  return (
    <div>
      <h1 className="text-2xl font-light tracking-[0.1em] uppercase text-ink mb-8">Dashboard</h1>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-10">
        {stats.map((s) => (
          <Link
            key={s.label}
            href={s.href}
            className="bg-[#C4B49C] p-6 hover:bg-[#D5C5B0] transition-colors group"
          >
            <p className="text-3xl font-light text-ink">{s.count}</p>
            <p className="text-[10px] tracking-widest uppercase text-[#8C7D67] mt-1">{s.label}</p>
          </Link>
        ))}
      </div>

      <div className="flex flex-wrap gap-3">
        <Link
          href="/admin/products/new"
          className="inline-block bg-ink text-[#F7F3EE] text-xs tracking-widest uppercase px-5 py-3 hover:bg-[#8C7D67] transition-colors"
        >
          + New Product
        </Link>
        <Link
          href="/admin/stores/new"
          className="inline-block border border-[#A89880] text-ink text-xs tracking-widest uppercase px-5 py-3 hover:border-ink transition-colors"
        >
          + New Location
        </Link>
      </div>
    </div>
  )
}
