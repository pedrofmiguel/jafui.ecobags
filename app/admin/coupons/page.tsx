import { createClient } from '@/lib/supabase/server'
import { CouponManager } from './CouponManager'
import type { Coupon } from '@/types'

export default async function AdminCouponsPage() {
  const supabase = await createClient()
  const { data } = await supabase
    .from('coupons')
    .select('*')
    .order('created_at', { ascending: false })

  return (
    <div>
      <h1 className="text-xl font-semibold text-[#0D0D0D] mb-1">Descontos</h1>
      <p className="text-sm text-gray-400 mb-8">
        Cupões que os clientes podem usar no checkout. O desconto aplica-se ao valor dos
        artigos, nunca ao envio.
      </p>
      <CouponManager initialCoupons={(data ?? []) as Coupon[]} />
    </div>
  )
}
