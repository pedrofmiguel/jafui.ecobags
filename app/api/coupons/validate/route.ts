import { NextRequest, NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/service'
import { checkCoupon, normalizeCode } from '@/lib/coupons'
import type { Coupon } from '@/types'
import { isLocale, LOCALE_COOKIE } from '@/lib/i18n/dictionaries'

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

    // The amounts it quotes are written the way the shopper's language writes prices.
    const cookie = req.cookies.get(LOCALE_COOKIE)?.value
    const result = checkCoupon((data as Coupon) ?? null, subtotal, new Date(), isLocale(cookie) ? cookie : 'pt')
    return NextResponse.json(result)
  } catch (err) {
    console.error('Coupon validation error:', err)
    return NextResponse.json(
      { valid: false, discount: 0, code: 'error', message: 'Não foi possível validar o cupão.' },
      { status: 500 }
    )
  }
}
