import Link from 'next/link'
import type { Metadata } from 'next'
import { getT } from '@/lib/i18n/server'
import { createServiceClient } from '@/lib/supabase/service'
import { confirmSumUpPayment } from '@/lib/order-payments'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT()
  return { title: t.meta.orderConfirmedTitle }
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/**
 * Where SumUp sends the customer after paying (the checkout's redirect_url,
 * ?order=<id>). Arriving here also asks SumUp whether the order is paid and
 * marks it so: the backup for when SumUp's own notification does not reach
 * the site. Only SumUp's answer counts, so visiting this page by hand
 * changes nothing.
 */
export default async function OrderConfirmedPage({
  searchParams,
}: {
  searchParams: Promise<{ order?: string }>
}) {
  const [{ order }, t] = await Promise.all([searchParams, getT()])

  if (order && UUID.test(order)) {
    try {
      await confirmSumUpPayment(createServiceClient(), { orderId: order })
    } catch (err) {
      // The thank-you page shows regardless; the notification or the
      // backoffice's "Verificar pagamento" will still find the payment.
      console.error('Payment check on return failed:', err)
    }
  }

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
