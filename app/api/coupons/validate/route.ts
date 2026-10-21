import { NextRequest, NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/service'
import { checkCoupon, normalizeCode } from '@/lib/coupons'
import type { Coupon } from '@/types'

/**
 * Preview only — tells the checkout what a code is worth so the customer sees
 * a total. The authoritative check happens again in /api/orders.
 */
export async function POST(req: NextRequest) {
  try {
    const { code, subtotal } = (await req.json()) as { code?: string; subtotal?: number }

    if (!code || typeof code !== 'string') {
      return NextResponse.json({ valid: false, discount: 0, code: 'empty', message: 'Introduz um código.' })
    }
    if (typeof subtotal !== 'number' || !Number.isFinite(subtotal) || subtotal < 0) {
      return NextResponse.json({ valid: false, discount: 0, code: 'error', message: 'Carrinho inválido.' })
    }

    const supabase = createServiceClient()
    const { data } = await supabase
      .from('coupons')
      .select('*')
      .eq('code', normalizeCode(code))
      .maybeSingle()

    const result = checkCoupon((data as Coupon) ?? null, subtotal)
    return NextResponse.json(result)
  } catch (err) {
    console.error('Coupon validation error:', err)
    return NextResponse.json(
      { valid: false, discount: 0, code: 'error', message: 'Não foi possível validar o cupão.' },
      { status: 500 }
    )
  }
}
