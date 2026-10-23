import Link from 'next/link'
import type { Metadata } from 'next'
import { getT } from '@/lib/i18n/server'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT()
  return { title: t.meta.orderConfirmedTitle }
}

export default async function OrderConfirmedPage() {
  const t = await getT()

  return (
    <div className="max-w-[1100px] mx-auto px-6 sm:px-8 pt-32 pb-28">
      <div className="rise max-w-[50ch] border-t border-ink pt-10">
        <p className="text-[11px] text-ink-faint mb-4">{t.orderConfirmed.eyebrow}</p>
        <h1 className="text-[30px] sm:text-[40px] leading-[1.1] tracking-[-0.02em] text-ink mb-5">
          {t.orderConfirmed.title}
        </h1>
        <p className="text-[14px] text-ink-muted leading-[1.6] mb-10">{t.orderConfirmed.body}</p>
        <Link
          href="/products"
          className="inline-block bg-ink text-paper text-[13px] px-10 py-3.5 transition-[background-color,scale] duration-150 hover:bg-ink-muted active:scale-[0.96]"
        >
          {t.orderConfirmed.cta}
        </Link>
      </div>
    </div>
  )
}
