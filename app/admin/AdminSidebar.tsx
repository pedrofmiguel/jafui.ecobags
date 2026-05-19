'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { Menu, X } from 'lucide-react'

const NAV_ITEMS = [
  { href: '/admin', label: 'Dashboard' },
  { href: '/admin/orders', label: 'Orders' },
  { href: '/admin/products', label: 'Products' },
  { href: '/admin/stores', label: 'Store Locations' },
  { href: '/admin/tags', label: 'Tags' },
  { href: '/admin/settings', label: 'Site Settings' },
]

function SidebarInner({ onNavClick }: { onNavClick?: () => void }) {
  return (
    <>
      <nav className="flex-1 p-3 space-y-1">
        {NAV_ITEMS.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavClick}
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
    </>
  )
}

export function AdminSidebar() {
  // mounted = overlay is in the DOM; visible = transitions have run (true = open, false = closing)
  const [mounted, setMounted] = useState(false)
  const [visible, setVisible] = useState(false)

  function openDrawer() {
    setMounted(true)
    // Two rAF ticks so the browser paints the initial (hidden) state before transitioning in
    requestAnimationFrame(() => requestAnimationFrame(() => setVisible(true)))
  }

  function closeDrawer() {
    setVisible(false)
    // Keep in DOM until slide-out finishes, then unmount
    setTimeout(() => setMounted(false), 300)
  }

  // Lock body scroll while open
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
      <aside className="hidden md:flex w-52 flex-shrink-0 border-r border-[#A89880]/40 bg-[#D5C5B0] flex-col">
        <div className="px-5 py-5 border-b border-[#A89880]/40">
          <p className="text-[10px] tracking-[0.3em] uppercase text-[#8C7D67]">Admin</p>
          <p className="text-sm tracking-widest uppercase text-ink font-light mt-0.5">Jafui</p>
        </div>
        <SidebarInner />
      </aside>

      {/* Mobile top bar */}
      <div className="md:hidden fixed top-0 left-0 right-0 z-50 h-12 bg-[#D5C5B0] border-b border-[#A89880]/40 flex items-center justify-between px-4">
        <div className="leading-tight">
          <p className="text-[9px] tracking-[0.3em] uppercase text-[#8C7D67]">Admin</p>
          <p className="text-xs tracking-widest uppercase text-ink font-light">Jafui</p>
        </div>
        <button
          onClick={openDrawer}
          className="text-ink/70 hover:text-ink transition-colors"
          aria-label="Open menu"
        >
          <Menu size={20} />
        </button>
      </div>

      {/* Mobile drawer — stays in DOM during close animation */}
      {mounted && (
        <div className="md:hidden fixed inset-0 z-50 flex">
          {/* Slide-in panel */}
          <div
            className={`w-64 bg-[#D5C5B0] flex flex-col h-full shadow-xl transition-transform duration-300 ease-in-out ${
              visible ? 'translate-x-0' : '-translate-x-full'
            }`}
          >
            <div className="px-5 py-4 border-b border-[#A89880]/40 flex items-center justify-between">
              <div>
                <p className="text-[10px] tracking-[0.3em] uppercase text-[#8C7D67]">Admin</p>
                <p className="text-sm tracking-widest uppercase text-ink font-light mt-0.5">Jafui</p>
              </div>
              <button
                onClick={closeDrawer}
                className="text-ink/70 hover:text-ink transition-colors"
                aria-label="Close menu"
              >
                <X size={18} />
              </button>
            </div>
            <SidebarInner onNavClick={closeDrawer} />
          </div>

          {/* Fading backdrop */}
          <div
            className={`flex-1 bg-ink/40 transition-opacity duration-300 ease-in-out ${
              visible ? 'opacity-100' : 'opacity-0'
            }`}
            onClick={closeDrawer}
          />
        </div>
      )}
    </>
  )
}
