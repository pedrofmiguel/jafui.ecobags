'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

export function Footer() {
  const pathname = usePathname()
  if (pathname === '/paused') return null

  return (
    <footer className="border-t border-[#A89880]/40 mt-16">
      <div className="max-w-6xl mx-auto px-4 py-10 grid grid-cols-1 md:grid-cols-3 gap-8">
        <div>
          <p className="font-light tracking-[0.3em] uppercase text-ink text-sm mb-2">Jafui</p>
          <p className="text-xs text-[#8C7D67] leading-relaxed max-w-xs">
            Handcrafted bags from upcycled sofas, curtains, and fabrics.<br />
            Made with love in Porto.
          </p>
        </div>

        <div>
          <p className="text-xs tracking-widest uppercase text-ink mb-3">Navigate</p>
          <ul className="space-y-2">
            {[
              { href: '/', label: 'Shop' },
              { href: '/about', label: 'About Us' },
              { href: '/where-to-find', label: 'Where to Find' },
              { href: '/wishlist', label: 'Wishlist' },
            ].map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="text-xs text-[#8C7D67] hover:text-ink transition-colors">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <p className="text-xs tracking-widest uppercase text-ink mb-3">Follow Us</p>
          <div className="flex gap-4">
            <a
              href="https://instagram.com"
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs text-[#8C7D67] hover:text-ink transition-colors tracking-wide"
            >
              Instagram
            </a>
            <a
              href="https://facebook.com"
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs text-[#8C7D67] hover:text-ink transition-colors tracking-wide"
            >
              Facebook
            </a>
          </div>
          <p className="text-xs text-[#8C7D67] mt-4">hello@jafui.pt</p>
        </div>
      </div>
      <div className="border-t border-[#A89880]/40 py-4 text-center">
        <p className="text-[10px] text-[#A89880] tracking-widest uppercase">
          © {new Date().getFullYear()} Jafui Ecobags — Porto
        </p>
      </div>
    </footer>
  )
}
