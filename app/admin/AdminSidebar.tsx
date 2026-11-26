'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Menu, X, ChevronsLeft, ChevronsRight } from 'lucide-react'
import { canOpen, ROLE_LABELS, type StaffRole } from '@/lib/staff'

const NAV_ITEMS = [
  { href: '/admin', label: 'Painel', exact: true },
  { href: '/admin/orders', label: 'Encomendas' },
  { href: '/admin/products', label: 'Produtos' },
  { href: '/admin/collections', label: 'Coleções' },
  { href: '/admin/shipping', label: 'Envios' },
  { href: '/admin/coupons', label: 'Descontos' },
  { href: '/admin/content', label: 'Textos' },
  { href: '/admin/stores', label: 'Localizações' },
  { href: '/admin/tags', label: 'Tags' },
  { href: '/admin/accounts', label: 'Contas' },
  { href: '/admin/settings', label: 'Definições' },
]

function SidebarInner({ role, onNavClick }: { role: StaffRole | null; onNavClick?: () => void }) {
  const pathname = usePathname()
  // Only what this account's role opens (lib/staff.ts); none on the login page.
  const items = role ? NAV_ITEMS.filter((item) => canOpen(role, item.href)) : []

  return (
    <>
      <nav className="flex-1 p-3 space-y-0.5">
        {items.map((item) => {
          const active = item.exact ? pathname === item.href : pathname.startsWith(item.href)
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onNavClick}
              className={`flex items-center px-3 py-2.5 text-[11px] tracking-widest uppercase rounded-sm transition-colors ${
                active
                  ? 'bg-white/10 text-white'
                  : 'text-white/70 hover:text-white hover:bg-white/5'
              }`}
            >
              {item.label}
            </Link>
          )
        })}
      </nav>
      <div className="p-3 border-t border-white/10">
        {role && (
          <p className="px-3 pb-2 text-[10px] tracking-widest uppercase text-white/50">{ROLE_LABELS[role]}</p>
        )}
        <form action="/api/admin/logout" method="POST">
          <button
            type="submit"
            className="w-full flex items-center gap-2 px-3 py-2.5 text-[11px] tracking-widest uppercase text-white/70 hover:text-white hover:bg-white/5 rounded-sm transition-colors"
          >
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>
              <polyline points="16 17 21 12 16 7"/>
              <line x1="21" y1="12" x2="9" y2="12"/>
            </svg>
            Sair
          </button>
        </form>
      </div>
    </>
  )
}

/** `role`: the signed-in account's; null on the login page. */
export function AdminSidebar({ role }: { role: StaffRole | null }) {
  const [mounted, setMounted] = useState(false)
  const [visible, setVisible] = useState(false)
  const [collapsed, setCollapsed] = useState(false)

  function openDrawer() {
    setMounted(true)
    requestAnimationFrame(() => requestAnimationFrame(() => setVisible(true)))
  }

  function closeDrawer() {
    setVisible(false)
    setTimeout(() => setMounted(false), 300)
  }

  useEffect(() => {
    if (mounted) {
      document.body.style.overflow = 'hidden'
    } else {
      document.body.style.overflow = ''
    }
    return () => { document.body.style.overflow = '' }
  }, [mounted])

  return (
    <>
      {/* Desktop sidebar */}
      <aside className={`hidden md:flex flex-shrink-0 bg-[#0D0D0D] flex-col h-screen sticky top-0 transition-all duration-300 ease-in-out ${collapsed ? 'w-12' : 'w-52'}`}>
        <div className={`border-b border-white/10 flex items-center justify-between ${collapsed ? 'px-2 py-5 flex-col gap-3' : 'px-5 py-5'}`}>
          {!collapsed && (
            <div>
              <p className="text-[11px] tracking-[0.4em] uppercase text-white/60">Admin</p>
              <p className="text-sm tracking-widest uppercase text-white font-light mt-0.5">Jafui</p>
            </div>
          )}
          <button
            onClick={() => setCollapsed((v) => !v)}
            className="text-white/60 hover:text-white transition-colors flex-shrink-0"
            aria-label={collapsed ? 'Expandir menu' : 'Recolher menu'}
          >
            {collapsed ? <ChevronsRight size={16} /> : <ChevronsLeft size={16} />}
          </button>
        </div>
        {!collapsed && <SidebarInner role={role} />}
      </aside>

      {/* Mobile top bar */}
      <div className="md:hidden fixed top-0 left-0 right-0 z-50 h-12 bg-[#0D0D0D] border-b border-white/10 flex items-center justify-between px-4">
        <div className="leading-tight">
          <p className="text-[11px] tracking-[0.3em] uppercase text-white/60">Admin</p>
          <p className="text-xs tracking-widest uppercase text-white font-light">Jafui</p>
        </div>
        <button
          onClick={openDrawer}
          className="text-white/60 hover:text-white transition-colors"
          aria-label="Abrir menu"
        >
          <Menu size={20} />
        </button>
      </div>

      {mounted && (
        <div className="md:hidden fixed inset-0 z-50 flex">
          <div
            className={`w-64 bg-[#0D0D0D] flex flex-col h-full shadow-xl transition-transform duration-300 ease-in-out ${
              visible ? 'translate-x-0' : '-translate-x-full'
            }`}
          >
            <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between">
              <div>
                <p className="text-[11px] tracking-[0.4em] uppercase text-white/60">Admin</p>
                <p className="text-sm tracking-widest uppercase text-white font-light mt-0.5">Jafui</p>
              </div>
              <button
                onClick={closeDrawer}
                className="text-white/60 hover:text-white transition-colors"
                aria-label="Fechar menu"
              >
                <X size={18} />
              </button>
            </div>
            <SidebarInner role={role} onNavClick={closeDrawer} />
          </div>
          <div
            className={`flex-1 bg-black/50 transition-opacity duration-300 ease-in-out ${
              visible ? 'opacity-100' : 'opacity-0'
            }`}
            onClick={closeDrawer}
          />
        </div>
      )}
    </>
  )
}
