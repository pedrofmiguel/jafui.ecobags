'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useCartStore } from '@/lib/stores/cart'
import { useWishlistStore } from '@/lib/stores/wishlist'
import { CartDrawer } from './CartDrawer'
import { ShoppingBag, Heart, Menu, X } from 'lucide-react'

export function Navbar() {
  const pathname = usePathname()
  const [cartOpen, setCartOpen] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [mounted, setMounted] = useState(false)
  const totalItems = useCartStore((s) => s.totalItems)
  const wishlistTotal = useWishlistStore((s) => s.totalItems)

  useEffect(() => { setMounted(true) }, [])

  // Close menu on route change
  useEffect(() => { setMenuOpen(false) }, [pathname])

  if (pathname === '/paused') return null

  const cartCount = mounted ? totalItems() : 0
  const wishCount = mounted ? wishlistTotal() : 0

  const links = [
    { href: '/', label: 'Loja' },
    { href: '/about', label: 'Sobre' },
    { href: '/where-to-find', label: 'Onde Encontrar' },
    { href: '/contactos', label: 'Contactos' },
  ]

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-[#A89880]/60 bg-[#C4B49C] backdrop-blur-sm">
        <div className="max-w-6xl mx-auto px-4 h-14 flex items-center justify-between">
          <Link href="/" className="font-light tracking-[0.3em] uppercase text-ink text-sm hover:opacity-60 transition-opacity">
            Jafui
          </Link>

          {/* Desktop nav */}
          <nav className="hidden md:flex items-center gap-8">
            {links.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className={`text-xs tracking-widest uppercase transition-colors ${
                  pathname === l.href ? 'text-ink' : 'text-ink/60 hover:text-ink'
                }`}
              >
                {l.label}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-4">
            <Link href="/wishlist" className="relative text-ink/60 hover:text-ink transition-colors">
              <Heart size={18} />
              {wishCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 w-4 h-4 bg-ink text-[#F7F3EE] rounded-full text-[9px] flex items-center justify-center">
                  {wishCount}
                </span>
              )}
            </Link>
            <button
              onClick={() => setCartOpen(true)}
              className="relative text-ink/60 hover:text-ink transition-colors"
              aria-label="Abrir saco"
            >
              <ShoppingBag size={18} />
              {cartCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 w-4 h-4 bg-ink text-[#F7F3EE] rounded-full text-[9px] flex items-center justify-center">
                  {cartCount}
                </span>
              )}
            </button>
            <button
              className="md:hidden text-ink/60 hover:text-ink transition-colors"
              onClick={() => setMenuOpen((v) => !v)}
              aria-label="Abrir menu"
            >
              <span className={`block transition-transform duration-200 ${menuOpen ? 'rotate-90' : 'rotate-0'}`}>
                {menuOpen ? <X size={18} /> : <Menu size={18} />}
              </span>
            </button>
          </div>
        </div>

        {/* Mobile menu */}
        <div
          className={`md:hidden overflow-hidden transition-all duration-300 ease-in-out bg-[#B8A48A] border-[#A89880]/60 ${
            menuOpen ? 'max-h-48 border-t opacity-100' : 'max-h-0 opacity-0'
          }`}
        >
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              onClick={() => setMenuOpen(false)}
              className={`block px-4 py-3 text-xs tracking-widest uppercase transition-colors hover:bg-[#A89880]/30 ${
                pathname === l.href ? 'text-ink' : 'text-ink/70 hover:text-ink'
              }`}
            >
              {l.label}
            </Link>
          ))}
        </div>
      </header>

      <CartDrawer open={cartOpen} onClose={() => setCartOpen(false)} />
    </>
  )
}
