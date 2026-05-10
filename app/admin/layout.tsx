import Link from 'next/link'
import type { Metadata } from 'next'

export const metadata: Metadata = { title: 'Admin — Jafui Ecobags' }

export default async function AdminLayout({ children }: { children: React.ReactNode }) {

  return (
    <div className="min-h-screen flex bg-[#EDE5D8]">
      <aside className="w-52 flex-shrink-0 border-r border-[#A89880]/40 bg-[#D5C5B0] flex flex-col">
        <div className="px-5 py-5 border-b border-[#A89880]/40">
          <p className="text-[10px] tracking-[0.3em] uppercase text-[#8C7D67]">Admin</p>
          <p className="text-sm tracking-widest uppercase text-ink font-light mt-0.5">Jafui</p>
        </div>
        <nav className="flex-1 p-3 space-y-1">
          {[
            { href: '/admin', label: 'Dashboard' },
            { href: '/admin/orders', label: 'Orders' },
            { href: '/admin/products', label: 'Products' },
            { href: '/admin/stores', label: 'Store Locations' },
            { href: '/admin/tags', label: 'Tags' },
            { href: '/admin/settings', label: 'Site Settings' },
          ].map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="block px-3 py-2 text-xs tracking-widest uppercase text-ink/70 hover:text-ink hover:bg-[#C4B49C] transition-colors rounded-sm"
            >
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="p-3 border-t border-[#A89880]/40">
          <form action="/api/admin/logout" method="POST">
            <button
              type="submit"
              className="w-full text-left px-3 py-2 text-xs tracking-widest uppercase text-[#8C7D67] hover:text-ink transition-colors"
            >
              Sign Out
            </button>
          </form>
        </div>
      </aside>
      <main className="flex-1 overflow-auto p-8">{children}</main>
    </div>
  )
}
