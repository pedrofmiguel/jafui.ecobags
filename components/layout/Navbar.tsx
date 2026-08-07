'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import Image from 'next/image'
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
  useEffect(() => { setMenuOpen(false) }, [pathname])

  if (pathname === '/paused' || pathname === '/coming-soon') return null

  const cartCount = mounted ? totalItems() : 0
  const wishCount = mounted ? wishlistTotal() : 0

  const links = [
    { href: '/', label: 'Loja' },
    { href: '/about', label: 'Sobre' },
    { href: '/como-funciona', label: 'Como Funciona' },
    { href: '/where-to-find', label: 'Onde Encontrar' },
    { href: '/contactos', label: 'Contactos' },
  ]

  return (
    <>
      <header className="sticky top-0 z-40 bg-[#0D0D0D] border-b border-white/10">
        <div className="max-w-6xl mx-auto px-4 h-14 flex items-center justify-between">

          {/* Logo */}
          <Link href="/" aria-label="Já Fui — página inicial">
            <Image
              src="/web-app-manifest-512x512.png"
              alt="Já Fui"
              width={44}
              height={44}
              className="h-10 w-auto"
              style={{ mixBlendMode: 'screen' }}
              priority
            />
          </Link>

          {/* Desktop nav */}
          <nav className="hidden md:flex items-center gap-8">
            {links.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className={`text-[11px] tracking-widest uppercase transition-colors ${
                  pathname === l.href
                    ? 'text-[#F0E8D8]'
                    : 'text-[#D4C4A8]/60 hover:text-[#D4C4A8]'
                }`}
              >
                {l.label}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-4">
            <Link href="/wishlist" className="relative text-[#D4C4A8]/60 hover:text-[#F0E8D8] transition-colors">
              <Heart size={18} />
              {wishCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 w-4 h-4 bg-[#D4C4A8] text-[#0D0D0D] rounded-full text-[9px] flex items-center justify-center font-bold">
                  {wishCount}
                </span>
              )}
            </Link>
            <button
              onClick={() => setCartOpen(true)}
              className="relative text-[#D4C4A8]/60 hover:text-[#F0E8D8] transition-colors"
              aria-label="Abrir cesto"
            >
              <ShoppingBag size={18} />
              {cartCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 w-4 h-4 bg-[#D4C4A8] text-[#0D0D0D] rounded-full text-[9px] flex items-center justify-center font-bold">
                  {cartCount}
                </span>
              )}
            </button>
            <button
              className="md:hidden text-[#D4C4A8]/60 hover:text-[#F0E8D8] transition-colors"
              onClick={() => setMenuOpen((v) => !v)}
              aria-label="Abrir menu"
            >
              {menuOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
          </div>
        </div>

        {/* Mobile menu */}
        <div
          className={`md:hidden overflow-hidden transition-all duration-300 ease-in-out bg-[#111] border-white/10 ${
            menuOpen ? 'max-h-96 border-t opacity-100' : 'max-h-0 opacity-0'
          }`}
        >
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              onClick={() => setMenuOpen(false)}
              className={`block px-4 py-3 text-[11px] tracking-widest uppercase transition-colors hover:bg-white/5 ${
                pathname === l.href ? 'text-[#F0E8D8]' : 'text-[#D4C4A8]/60 hover:text-[#D4C4A8]'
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
