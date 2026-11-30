import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'

/**
 * The large "← Voltar à loja" at the top of a piece's page and a coleção's,
 * set at the page's own margin rather than on the content grid, as the frame
 * places it. Shared so the two pages put it in the same place and the same
 * size. No hooks: it renders on the server or inside a client component alike.
 */
export function BackLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className="group inline-flex items-center gap-3 text-[18px] sm:text-[21px] tracking-[-0.01em] text-ink hover:text-ink-muted transition-colors duration-150"
    >
      <ArrowLeft
        size={22}
        strokeWidth={1.5}
        aria-hidden
        className="transition-transform duration-200 ease-out group-hover:-translate-x-1 motion-reduce:transition-none"
      />
      {children}
    </Link>
  )
}
