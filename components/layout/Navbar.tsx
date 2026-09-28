'use client'

import { useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { usePathname } from 'next/navigation'
import { useCartStore } from '@/lib/stores/cart'
import { useWishlistStore } from '@/lib/stores/wishlist'
import { useIsMounted } from '@/lib/hooks/useIsMounted'
import { CartDrawer } from './CartDrawer'
import { useT } from '@/components/i18n/I18nProvider'
import { LanguageSwitcher } from '@/components/i18n/LanguageSwitcher'
import { ShoppingBag, Heart, Menu, X } from 'lucide-react'

/**
 * No bar. The header is fixed, fully transparent and carries no surface of
 * its own, so on the front page it floats over the photograph and everywhere
 * else it sits on white.
 *
 * Everything in it is black rather than the reference's white mark: the top
 * of the hero photograph is a pale wall (luminance 0.86), where white type
 * would drop to roughly 1.3:1 against its background and disappear.
 */
export function Navbar() {
  const { t } = useT()
  const pathname = usePathname()
  const [cartOpen, setCartOpen] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const mounted = useIsMounted()
  const totalItems = useCartStore((s) => s.totalItems)
  const wishlistTotal = useWishlistStore((s) => s.totalItems)

  // Close the mobile menu on navigation. Deriving from pathname during render
  // avoids an effect that would setState on every route change.
  const [menuPath, setMenuPath] = useState(pathname)
  if (menuPath !== pathname) {
    setMenuPath(pathname)
    if (menuOpen) setMenuOpen(false)
  }

  if (pathname === '/paused' || pathname === '/coming-soon') return null

  const cartCount = mounted ? totalItems() : 0
  const wishCount = mounted ? wishlistTotal() : 0

  const links = [
    { href: '/products', label: t.nav.shop },
    { href: '/about', label: t.nav.about },
    { href: '/como-funciona', label: t.nav.howItWorks },
    { href: '/where-to-find', label: t.nav.whereToFind },
    { href: '/contactos', label: t.nav.contact },
  ]

  return (
    <>
      <header className="fixed top-0 left-0 right-0 z-40 pointer-events-none">
        <div className="flex items-start justify-between p-6 sm:p-8">

          <Link href="/" aria-label="Já Fui" className="pointer-events-auto">
            <Image
              src="/brand/jafui-mark-black.png"
              alt="Já Fui"
              width={609}
              height={604}
              className="w-10 h-auto sm:w-12"
              priority
            />
          </Link>

          <div className="flex items-center gap-6 pointer-events-auto">
            <nav className="hidden lg:flex items-center gap-6">
              {links.map((l) => (
                <Link
                  key={l.href}
                  href={l.href}
                  className={`relative group text-[12px] leading-none transition-colors duration-150 ${
                    pathname === l.href ? 'text-ink' : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  {l.label}
                  <span
                    aria-hidden
                    className={`pointer-events-none absolute -bottom-1.5 left-0 h-px w-full bg-current origin-left transition-transform duration-200 ease-[cubic-bezier(0.2,0,0,1)] motion-reduce:transition-none ${
                      pathname === l.href ? 'scale-x-100' : 'scale-x-0 group-hover:scale-x-100'
                    }`}
                  />
                </Link>
              ))}
            </nav>

            <LanguageSwitcher className="hidden sm:flex" />

            <Link
              href="/wishlist"
              aria-label={t.nav.wishlist}
              className="relative text-ink-muted hover:text-ink transition-[color,scale] duration-150 active:scale-[0.96]"
            >
              <Heart size={17} strokeWidth={1.5} />
              {wishCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 min-w-[15px] h-[15px] px-[3px] bg-ink text-paper rounded-full text-[9px] leading-[15px] text-center tabular-nums">
                  {wishCount}
                </span>
              )}
            </Link>

            <button
              onClick={() => setCartOpen(true)}
              className="relative text-ink-muted hover:text-ink transition-[color,scale] duration-150 active:scale-[0.96]"
              aria-label={t.nav.openCart}
            >
              <ShoppingBag size={17} strokeWidth={1.5} />
              {cartCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 min-w-[15px] h-[15px] px-[3px] bg-ink text-paper rounded-full text-[9px] leading-[15px] text-center tabular-nums">
                  {cartCount}
                </span>
              )}
            </button>

            {/* Both glyphs stay mounted and cross-fade, so the control never
                jumps between two icons mid-press. */}
            <button
              className="lg:hidden relative w-[18px] h-[18px] text-ink transition-[color,scale] duration-150 active:scale-[0.96]"
              onClick={() => setMenuOpen((v) => !v)}
              aria-label={t.nav.openMenu}
              aria-expanded={menuOpen}
            >
              <Menu
                size={18}
                strokeWidth={1.5}
                aria-hidden
                className={`absolute inset-0 transition-[opacity,scale,filter] duration-200 ease-[cubic-bezier(0.2,0,0,1)] motion-reduce:transition-none ${
                  menuOpen ? 'opacity-0 scale-25 blur-[4px]' : 'opacity-100 scale-100 blur-0'
                }`}
              />
              <X
                size={18}
                strokeWidth={1.5}
                aria-hidden
                className={`absolute inset-0 transition-[opacity,scale,filter] duration-200 ease-[cubic-bezier(0.2,0,0,1)] motion-reduce:transition-none ${
                  menuOpen ? 'opacity-100 scale-100 blur-0' : 'opacity-0 scale-25 blur-[4px]'
                }`}
              />
            </button>
          </div>
        </div>
      </header>

      {/* Full-height vertical menu. White, typographic, nothing else in it. */}
      <div
        aria-hidden={!menuOpen}
        className={`lg:hidden fixed inset-0 z-30 bg-ground transition-[opacity,transform] duration-300 ease-[cubic-bezier(0.2,0,0,1)] motion-reduce:transition-none ${
          menuOpen
            ? 'opacity-100 translate-y-0 pointer-events-auto'
            : 'opacity-0 -translate-y-1 pointer-events-none'
        }`}
      >
        <nav className="h-full flex flex-col justify-center gap-1 px-8">
          {links.map((l, i) => (
            <Link
              key={l.href}
              href={l.href}
              onClick={() => setMenuOpen(false)}
              tabIndex={menuOpen ? 0 : -1}
              style={{ transitionDelay: menuOpen ? `${80 + i * 40}ms` : '0ms' }}
              className={`py-2 text-[28px] leading-tight tracking-[-0.02em] transition-[opacity,transform] duration-300 ease-out motion-reduce:transition-none ${
                menuOpen ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2'
              } ${pathname === l.href ? 'text-ink' : 'text-ink-muted hover:text-ink'}`}
            >
              {l.label}
            </Link>
          ))}
          <div className="mt-10">
            <LanguageSwitcher />
          </div>
        </nav>
      </div>

      <CartDrawer open={cartOpen} onClose={() => setCartOpen(false)} />
    </>
  )
}
