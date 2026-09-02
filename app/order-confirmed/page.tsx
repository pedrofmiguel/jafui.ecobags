import Link from 'next/link'
import type { Metadata } from 'next'
import { getT } from '@/lib/i18n/server'

export const metadata: Metadata = {
  title: 'Pagamento Confirmado — Jafui Ecobags',
}

export default async function OrderConfirmedPage() {
  const t = await getT()

  return (
    <div className="max-w-lg mx-auto px-4 py-24 text-center">
      <p className="text-[10px] tracking-[0.4em] uppercase text-[#8C7D67] mb-2">
        {t.orderConfirmed.eyebrow}
      </p>
      <h1 className="text-3xl font-light tracking-[0.15em] uppercase text-ink mb-4">
        {t.orderConfirmed.title}
      </h1>
      <p className="text-sm text-[#8C7D67] leading-relaxed mb-10">
        {t.orderConfirmed.body}
      </p>
      <Link
        href="/products"
        className="inline-block bg-ink text-[#F7F3EE] text-xs tracking-widest uppercase px-10 py-3 hover:bg-[#8C7D67] transition-colors"
      >
        {t.orderConfirmed.cta}
      </Link>
    </div>
  )
}
