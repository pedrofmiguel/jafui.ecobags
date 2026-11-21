import Link from 'next/link'
import { getT } from '@/lib/i18n/server'

/**
 * A dead address says so, instead of silently sending the visitor home.
 *
 * Next routes two cases through this one file: URLs that match no route at
 * all, and notFound() thrown by a page that did match, such as a coleção
 * that is switched off or has no pieces left. A sold product has its own
 * page (UnavailablePiece), which can suggest pieces like it. Next marks this
 * page noindex by itself.
 */
export default async function NotFound() {
  const t = await getT()

  return (
    <div className="max-w-[1100px] mx-auto px-6 sm:px-8 pt-32 pb-28">
      <div className="rise max-w-[52ch]">
        <p className="text-[12px] text-ink-muted mb-4">{t.notFound.eyebrow}</p>
        <h1 className="text-[30px] sm:text-[40px] leading-[1.1] tracking-[-0.02em] text-ink mb-5 text-balance">
          {t.notFound.title}
        </h1>
        <p className="text-[15px] text-ink-muted leading-[1.6] mb-10">{t.notFound.body}</p>
        <div className="flex flex-wrap items-center gap-x-8 gap-y-4">
          <Link
            href="/products"
            className="inline-block border border-ink text-ink text-[13px] px-10 py-3.5 transition-[background-color,color,scale] duration-150 hover:bg-ink hover:text-paper active:scale-[0.96]"
          >
            {t.notFound.shop}
          </Link>
          <Link
            href="/"
            className="text-[13px] text-ink underline underline-offset-4 hover:text-ink-muted transition-colors duration-150"
          >
            {t.notFound.home}
          </Link>
        </div>
      </div>
    </div>
  )
}
