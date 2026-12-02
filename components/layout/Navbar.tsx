'use client'

import { useState, useEffect, useSyncExternalStore } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { usePathname } from 'next/navigation'
import { useCartStore } from '@/lib/stores/cart'
import { useCartDrawer } from '@/lib/stores/ui'
import { useWishlistStore } from '@/lib/stores/wishlist'
import { useIsMounted } from '@/lib/hooks/useIsMounted'
import { CartDrawer } from './CartDrawer'
import { useT } from '@/components/i18n/I18nProvider'
import { LanguageSwitcher } from '@/components/i18n/LanguageSwitcher'
import { ShoppingBag, Heart, Menu, X } from 'lucide-react'

/** Where the header shows its links instead of the ☰ menu. Tailwind's `lg`. */
const DESKTOP_QUERY = '(min-width: 64rem)'

function subscribeScroll(onChange: () => void) {
  window.addEventListener('scroll', onChange, { passive: true })
  return () => window.removeEventListener('scroll', onChange)
}

/**
 * The header.
 *
 * At the top of a page it is clear, as the designer drew it, over the
 * photograph or ground beneath. Once the page scrolls it takes a solid
 * ground and a hairline, so it never sits on top of photographs, prices or
 * buttons. A coleção's page has it solid from the start. The ground is --header-ground (globals.css): the page white,
 * or the front page's sand there.
 *
 * On desktop the pages are listed in the header; the ☰ menu is for phones
 * and tablets only. PT / EN sits beside the links on desktop and at the foot
 * of the phone menu.
 *
 * While clear, the mark and glyphs turn white over any section marked
 * data-header="light" (the Sobre page's olive and ochre slides) and stay
 * black everywhere else.
 *
 * Every glyph is a 44px target; the icons keep their size inside it.
 */
/** Pages shown without the header (and so without the bar above it). */
export const BARE_PATHS = ['/paused', '/coming-soon', '/entrar']

export function Navbar({ announcement = null }: { announcement?: string | null }) {
  const { t } = useT()
  const pathname = usePathname()
  const cartOpen = useCartDrawer((s) => s.open)
  const setCartOpen = useCartDrawer((s) => s.setOpen)
  const [menuOpen, setMenuOpen] = useState(false)
  const mounted = useIsMounted()
  // Select the counts, not the stores' totalItems functions: a function
  // reference never changes, so the badges would only update when something
  // else happened to re-render the bar, and stayed stale after an add or an
  // order.
  const cartTotal = useCartStore((s) => s.items.reduce((n, i) => n + i.quantity, 0))
  const wishlistTotal = useWishlistStore((s) => s.items.length)

  // Solid once the page has moved at all. Read as a boolean, so the header
  // re-renders when it crosses the line rather than on every scroll event.
  const scrolled = useSyncExternalStore(subscribeScroll, () => window.scrollY > 8, () => false)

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

  // The overlay covers the page, so the page behind it must not scroll. It
  // also closes if the window grows to desktop width, where the ☰ button that
  // would close it is no longer shown.
  useEffect(() => {
    if (!menuOpen) return
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setMenuOpen(false)
    }
    const desktop = window.matchMedia(DESKTOP_QUERY)
    function onDesktop(e: MediaQueryListEvent) {
      if (e.matches) setMenuOpen(false)
    }
    window.addEventListener('keydown', onKey)
    desktop.addEventListener('change', onDesktop)
    return () => {
      window.removeEventListener('keydown', onKey)
      desktop.removeEventListener('change', onDesktop)
      document.body.style.overflow = previous
    }
  }, [menuOpen])

  if (BARE_PATHS.includes(pathname)) return null

  const cartCount = mounted ? cartTotal : 0
  const wishCount = mounted ? wishlistTotal : 0

  // A coleção's page opens on its cover photograph, under the header, where
  // the clear header's grey links got lost in the photo. There it is solid
  // from the start (known from the path, so from the first paint).
  const solidPage = pathname.startsWith('/collections/')
  const solid = !menuOpen && (solidPage || (mounted && scrolled))
  // The open menu is white whatever is behind it, and so is a solid header.
  const light = tone.path === pathname && tone.dark && !menuOpen && !solid

  const links = [
    { href: '/products', label: t.nav.shop },
    { href: '/about', label: t.nav.about },
    { href: '/como-funciona', label: t.nav.howItWorks },
    { href: '/where-to-find', label: t.nav.whereToFind },
    { href: '/contactos', label: t.nav.contact },
  ]
  const isCurrent = (href: string) => pathname === href || pathname.startsWith(`${href}/`)

  const badge = `absolute -top-1.5 -right-1.5 min-w-[15px] h-[15px] px-[3px] rounded-full text-[9px] leading-[15px] text-center tabular-nums transition-colors duration-300 ${
    light ? 'bg-paper text-ink' : 'bg-ink text-paper'
  }`
  const glyph = `relative grid place-items-center size-11 transition-[color,scale] duration-300 active:scale-[0.96] ${
    light ? 'text-paper/85 hover:text-paper' : 'text-ink-muted hover:text-ink'
  }`
  const headerLink = (current: boolean) =>
    `py-3 text-[14px] tracking-[-0.01em] transition-colors duration-200 ${
      light
        ? current
          ? 'text-paper'
          : 'text-paper/80 hover:text-paper'
        : current
          ? 'text-ink'
          : 'text-ink-muted hover:text-ink'
    }`
  // Both marks stay mounted and cross-fade, as the menu glyphs do.
  const mark = 'w-10 h-auto sm:w-12 transition-opacity duration-300 motion-reduce:transition-none'

  return (
    <>
      <header
        className={`fixed top-0 left-0 right-0 z-50 border-b transition-[background-color,border-color] duration-200 motion-reduce:transition-none ${
          solid
            ? 'bg-[var(--header-ground)] border-border'
            : 'bg-transparent border-transparent pointer-events-none'
        }`}
      >
        {/* The bar above the menu (Textos → Menu e rodapé → Faixa no topo):
            the ink of the front page's button on its sand, in small capitals,
            on one line whatever the screen. Its height is --jf-bar. */}
        {announcement && (
          <p className="h-[var(--jf-bar)] flex items-center justify-center px-4 bg-jf-ink text-jf-sand text-[11px] font-medium tracking-[0.16em] uppercase pointer-events-auto">
            <span className="truncate">{announcement}</span>
          </p>
        )}

        {/* The pages' own column (1440 wide, 40px in), so the mark and the
            glyphs share the left and right edges of the content under them.
            Tighter once solid, so the bar takes less of the screen. */}
        <div
          className={`mx-auto max-w-[1440px] flex items-center justify-between px-6 sm:px-10 transition-[padding] duration-200 motion-reduce:transition-none ${
            solid ? 'py-2 sm:py-3' : 'py-5 sm:py-7'
          }`}
        >
          {/* A block with room around the mark: as an inline link the
              clickable box followed the line, not the image, and was no
              bigger than the mark. The negative margin keeps the mark where
              it was while the padding widens what takes the click. */}
          <Link href="/" aria-label={t.nav.home} className="pointer-events-auto block -m-3 p-3">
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

          <div className="flex items-center pointer-events-auto">
            <nav aria-label={t.nav.main} className="hidden lg:flex items-center gap-7 mr-6">
              {links.map((l) => (
                <Link
                  key={l.href}
                  href={l.href}
                  aria-current={isCurrent(l.href) ? 'page' : undefined}
                  className={headerLink(isCurrent(l.href))}
                >
                  {l.label}
                </Link>
              ))}
            </nav>

            <LanguageSwitcher tone={light ? 'light' : 'dark'} className="hidden lg:flex mr-3" />

            {/* The last glyph's box overhangs by the room around its icon,
                so the icon itself stays on the column's right edge. */}
            <div className="flex items-center -mr-[13px]">
              <Link href="/wishlist" aria-label={t.nav.wishlist} className={glyph}>
                <span className="relative">
                  <Heart size={17} strokeWidth={1.5} />
                  {wishCount > 0 && <span className={badge}>{wishCount}</span>}
                </span>
              </Link>

              <button
                type="button"
                onClick={() => setCartOpen(true)}
                className={glyph}
                aria-label={t.nav.openCart}
              >
                <span className="relative">
                  <ShoppingBag size={17} strokeWidth={1.5} />
                  {cartCount > 0 && <span className={badge}>{cartCount}</span>}
                </span>
              </button>

              {/* Both glyphs stay mounted and cross-fade, so the control never
                  jumps between two icons mid-press. */}
              <button
                type="button"
                className={`${glyph} lg:hidden ${light ? 'text-paper' : 'text-ink'}`}
                onClick={() => setMenuOpen((v) => !v)}
                aria-label={t.nav.openMenu}
                aria-expanded={menuOpen}
                aria-controls="site-menu"
              >
                <span className="relative block size-[18px]">
                  <Menu
                    size={18}
                    strokeWidth={1.5}
                    aria-hidden
                    className={`absolute inset-0 transition-[opacity,scale,filter] duration-150 ease-[cubic-bezier(0.2,0,0,1)] motion-reduce:transition-none ${
                      menuOpen ? 'opacity-0 scale-25 blur-[4px]' : 'opacity-100 scale-100 blur-0'
                    }`}
                  />
                  <X
                    size={18}
                    strokeWidth={1.5}
                    aria-hidden
                    className={`absolute inset-0 transition-[opacity,scale,filter] duration-150 ease-[cubic-bezier(0.2,0,0,1)] motion-reduce:transition-none ${
                      menuOpen ? 'opacity-100 scale-100 blur-0' : 'opacity-0 scale-25 blur-[4px]'
                    }`}
                  />
                </span>
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* ── Phone menu ──────────────────────────────────────────
          Sits under the header so the mark and the close control stay put
          while the panel arrives beneath them. Quick: the panel and every
          link are in place within 300ms of the tap. */}
      <div
        id="site-menu"
        inert={!menuOpen}
        aria-hidden={!menuOpen}
        className={`lg:hidden fixed inset-0 z-40 bg-ground transition-[opacity,transform] duration-[180ms] ease-[cubic-bezier(0.2,0,0,1)] motion-reduce:transition-none ${
          menuOpen
            ? 'opacity-100 translate-y-0 pointer-events-auto'
            : 'opacity-0 -translate-y-3 pointer-events-none'
        }`}
      >
        <nav aria-label={t.nav.main} className="h-full flex flex-col justify-center px-6 sm:px-12">
          {links.map((l, i) => (
            <Link
              key={l.href}
              href={l.href}
              onClick={() => setMenuOpen(false)}
              tabIndex={menuOpen ? 0 : -1}
              aria-current={isCurrent(l.href) ? 'page' : undefined}
              // Staggered so the list reads top to bottom on arrival rather
              // than appearing as one block, but tightly.
              style={{ transitionDelay: menuOpen ? `${i * 20}ms` : '0ms' }}
              className={`group w-fit py-2 sm:py-3 text-[clamp(2rem,7vw,4.5rem)] leading-[1.08] tracking-[-0.03em] transition-[opacity,transform,color] duration-[180ms] ease-out motion-reduce:transition-none ${
                menuOpen ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-3'
              } ${isCurrent(l.href) ? 'text-ink' : 'text-ink-muted hover:text-ink'}`}
            >
              {l.label}
            </Link>
          ))}

          <div
            style={{ transitionDelay: menuOpen ? `${links.length * 20}ms` : '0ms' }}
            className={`mt-10 -ml-3 transition-[opacity,transform] duration-[180ms] ease-out motion-reduce:transition-none ${
              menuOpen ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-3'
            }`}
          >
            <LanguageSwitcher size="lg" />
          </div>
        </nav>
      </div>

      <CartDrawer open={cartOpen} onClose={() => setCartOpen(false)} />
    </>
  )
}
