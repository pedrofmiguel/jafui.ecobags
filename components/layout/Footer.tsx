'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

export function Footer() {
  const pathname = usePathname()
  if (pathname === '/paused') return null

  return (
    <footer className="bg-ink mt-16">
      <div className="max-w-6xl mx-auto px-4 py-12 grid grid-cols-1 md:grid-cols-3 gap-10">
        <div>
          <p className="font-light tracking-[0.3em] uppercase text-[#d9c8b4] text-base mb-3">Jafui</p>
          <p className="text-sm text-[#A89880] leading-relaxed max-w-xs">
            Malas artesanais feitas de sofás, cortinas e tecidos reutilizados.<br />
            Feitas com amor no Porto.
          </p>
        </div>

        <div>
          <p className="text-[11px] tracking-widest uppercase text-[#d9c8b4] mb-4">Navegar</p>
          <ul className="space-y-2.5">
            {[
              { href: '/', label: 'Loja' },
              { href: '/about', label: 'Sobre Nós' },
              { href: '/where-to-find', label: 'Onde Encontrar' },
              { href: '/wishlist', label: 'Favoritos' },
              { href: '/como-funciona', label: 'Como Funciona' },
              { href: '/contactos', label: 'Contactos' },
            ].map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="text-sm text-[#A89880] hover:text-[#F7F3EE] transition-colors">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <p className="text-[11px] tracking-widest uppercase text-[#d9c8b4] mb-4">Seguir</p>
          <div className="flex flex-col gap-2.5">
            <a
              href="https://www.instagram.com/jafui.ecobags/"
              target="_blank"
              rel="noopener noreferrer"
              className="text-sm text-[#A89880] hover:text-[#F7F3EE] transition-colors"
            >
              Instagram
            </a>
            <a
              href="https://www.facebook.com/p/Atelier-J%C3%A1-Fui-61579929422040/"
              target="_blank"
              rel="noopener noreferrer"
              className="text-sm text-[#A89880] hover:text-[#F7F3EE] transition-colors"
            >
              Facebook
            </a>
          </div>
          <a
            href="mailto:jafui.ecobags@gmail.com"
            className="text-sm text-[#A89880] hover:text-[#F7F3EE] transition-colors mt-5 inline-block"
          >
            jafui.ecobags@gmail.com
          </a>
        </div>
      </div>
      <div className="border-t border-[#F7F3EE]/10 py-4 text-center">
        <p className="text-xs text-[#A89880]/60 tracking-widest uppercase">
          © {new Date().getFullYear()} Jafui Ecobags — Porto
        </p>
      </div>
    </footer>
  )
}
