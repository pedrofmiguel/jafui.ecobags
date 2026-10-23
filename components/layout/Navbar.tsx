'use client'

import { useState, useEffect } from 'react'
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
 * No links in the header at all.
 *
 * Navigation used to sit as small grey type across the top, which on a page
 * whose first element is a full-bleed photograph meant the labels landed on
 * whatever the image happened to be. On a pale wall it read; on a bright
 * outdoor shot it vanished. Moving the whole menu behind one control solves
 * that structurally rather than managing it image by image: what remains
 * over the photograph is the mark and three glyphs.
 *
 * Those turn white over any section marked data-header="light" (the front
 * page's green frame) and stay black everywhere else.
 */
export function Navbar() {
  const { t } = useT()
  const pathname = usePathname()
  const [cartOpen, setCartOpen] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const mounted = useIsMounted()
  // Select the counts, not the stores' totalItems functions: a function
  // reference never changes, so the badges would only update when something
  // else happened to re-render the bar, and stayed stale after an add or an
  // order.
  const cartTotal = useCartStore((s) => s.items.reduce((n, i) => n + i.quantity, 0))
  const wishlistTotal = useWishlistStore((s) => s.items.length)

  // Close the menu on navigation. Deriving from pathname during render avoids
  // an effect that would setState on every route change.
  const [menuPath, setMenuPath] = useState(pathname)
  if (menuPath !== pathname) {
    setMenuPath(pathname)
    if (menuOpen) setMenuOpen(false)
  }

  // White over dark sections. A section marked data-header="light" turns the
  // mark and glyphs white while it passes behind them, judged on a one-pixel
  // line through the glyphs' middle, so the switch happens as the edge
  // crosses them rather than the top of the screen. The header knows nothing
  // about which page it is on. The result carries the path it was measured
  // on, so a page with no marked section never inherits the last page's.
  const [tone, setTone] = useState({ path: '', dark: false })
  useEffect(() => {
    const sections = Array.from(document.querySelectorAll('[data-header="light"]'))
    if (sections.length === 0) return
    const behind = new Set<Element>()
    let observer: IntersectionObserver | undefined

    const watch = () => {
      observer?.disconnect()
      behind.clear()
      const line = window.innerWidth >= 640 ? 56 : 44
      observer = new IntersectionObserver(
        (records) => {
          for (const r of records) {
            if (r.isIntersecting) behind.add(r.target)
            else behind.delete(r.target)
          }
          setTone({ path: pathname, dark: behind.size > 0 })
        },
        { rootMargin: `-${line}px 0px -${Math.max(window.innerHeight - line - 1, 0)}px 0px` }
      )
      sections.forEach((s) => observer!.observe(s))
    }

    watch()
    // The line is measured from the bottom too, so it moves when the window does.
    window.addEventListener('resize', watch)
    return () => {
      observer?.disconnect()
      window.removeEventListener('resize', watch)
    }
  }, [pathname])
  // The open menu is white whatever is behind it.
  const light = tone.path === pathname && tone.dark && !menuOpen

  // The overlay covers the page, so the page behind it must not scroll.
  useEffect(() => {
    if (!menuOpen) return
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setMenuOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = previous
    }
  }, [menuOpen])

  if (pathname === '/paused' || pathname === '/coming-soon') return null

  const cartCount = mounted ? cartTotal : 0
  const wishCount = mounted ? wishlistTotal : 0

  const links = [
    { href: '/products', label: t.nav.shop },
    { href: '/about', label: t.nav.about },
    { href: '/como-funciona', label: t.nav.howItWorks },
    { href: '/where-to-find', label: t.nav.whereToFind },
    { href: '/contactos', label: t.nav.contact },
  ]

  const badge = `absolute -top-1.5 -right-1.5 min-w-[15px] h-[15px] px-[3px] rounded-full text-[9px] leading-[15px] text-center tabular-nums transition-colors duration-300 ${
    light ? 'bg-paper text-ink' : 'bg-ink text-paper'
  }`
  const glyph = `relative transition-[color,scale] duration-300 active:scale-[0.96] ${
    light ? 'text-paper/85 hover:text-paper' : 'text-ink-muted hover:text-ink'
  }`
  // Both marks stay mounted and cross-fade, as the menu glyphs do.
  const mark = 'w-10 h-auto sm:w-12 transition-opacity duration-300 motion-reduce:transition-none'

  return (
    <>
      <header className="fixed top-0 left-0 right-0 z-50 pointer-events-none">
        {/* The pages' own column (1440 wide, 40px in), so the mark and the
            glyphs share the left and right edges of the content under them. */}
        <div className="mx-auto max-w-[1440px] flex items-start justify-between px-6 sm:px-10 py-6 sm:py-8">

          {/* A block with room around the mark: as an inline link the
              clickable box followed the line, not the image, and was no
              bigger than the mark. The negative margin keeps the mark where
              it was while the padding widens what takes the click. */}
          <Link href="/" aria-label="Já Fui" className="pointer-events-auto block -m-3 p-3">
            <span className="relative block">
              <Image
                src="/brand/jafui-mark-black.png"
                alt=""
                width={609}
                height={604}
                className={`${mark} ${light ? 'opacity-0' : 'opacity-100'}`}
                priority
              />
              <Image
                src="/brand/jafui-mark-white.png"
                alt=""
                width={609}
                height={604}
                className={`${mark} absolute inset-0 ${light ? 'opacity-100' : 'opacity-0'}`}
                priority
              />
            </span>
          </Link>

          <div className="flex items-center gap-5 pointer-events-auto">
            <Link href="/wishlist" aria-label={t.nav.wishlist} className={glyph}>
              <Heart size={17} strokeWidth={1.5} />
              {wishCount > 0 && <span className={badge}>{wishCount}</span>}
            </Link>

            <button onClick={() => setCartOpen(true)} className={glyph} aria-label={t.nav.openCart}>
              <ShoppingBag size={17} strokeWidth={1.5} />
              {cartCount > 0 && <span className={badge}>{cartCount}</span>}
            </button>

            {/* Both glyphs stay mounted and cross-fade, so the control never
                jumps between two icons mid-press. */}
            <button
              className={`relative w-[18px] h-[18px] transition-[color,scale] duration-300 active:scale-[0.96] ${
                light ? 'text-paper' : 'text-ink'
              }`}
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

      {/* ── Full page menu ──────────────────────────────────────
          Sits under the header so the mark and the close control
          stay put while the panel arrives beneath them. */}
      <div
        id="site-menu"
        aria-hidden={!menuOpen}
        className={`fixed inset-0 z-40 bg-ground transition-[opacity,transform] duration-[350ms] ease-[cubic-bezier(0.2,0,0,1)] motion-reduce:transition-none ${
          menuOpen
            ? 'opacity-100 translate-y-0 pointer-events-auto'
            : 'opacity-0 -translate-y-3 pointer-events-none'
        }`}
      >
        <nav className="h-full flex flex-col justify-center px-6 sm:px-12 lg:px-20">
          {links.map((l, i) => (
            <Link
              key={l.href}
              href={l.href}
              onClick={() => setMenuOpen(false)}
              tabIndex={menuOpen ? 0 : -1}
              // Staggered so the list reads top to bottom on arrival rather
              // than appearing as one block.
              style={{ transitionDelay: menuOpen ? `${120 + i * 55}ms` : '0ms' }}
              className={`group w-fit py-2 sm:py-3 text-[clamp(2rem,7vw,4.5rem)] leading-[1.08] tracking-[-0.03em] transition-[opacity,transform,color] duration-[400ms] ease-out motion-reduce:transition-none ${
                menuOpen ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
              } ${pathname === l.href ? 'text-ink' : 'text-ink-muted hover:text-ink'}`}
            >
              {l.label}
            </Link>
          ))}

          <div
            style={{ transitionDelay: menuOpen ? `${120 + links.length * 55}ms` : '0ms' }}
            className={`mt-12 transition-[opacity,transform] duration-[400ms] ease-out motion-reduce:transition-none ${
              menuOpen ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
            }`}
          >
            <LanguageSwitcher />
          </div>
        </nav>
      </div>

      <CartDrawer open={cartOpen} onClose={() => setCartOpen(false)} />
    </>
  )
}
