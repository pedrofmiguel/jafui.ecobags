import { NextRequest, NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/service'
import { sendEmail } from '@/lib/resend'
import { pendingEmail, emailText } from '@/lib/email-templates'
import { checkCoupon, normalizeCode } from '@/lib/coupons'
import { variantImages } from '@/lib/products'
import type { Coupon as CouponRow, ProductVariant } from '@/types'
import { formatPrice } from '@/lib/format'

function esc(s: string) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

interface CheckoutItem {
  product_id: string
  variant_id?: string
  quantity: number
}

interface CustomerInfo {
  name: string
  email: string
  phone?: string
  address: string
  city: string
  postal_code: string
  /** Asked for mail delivery only. */
  country?: string
  notes?: string
}

export async function POST(req: NextRequest) {
  try {
    const {
      customer,
      items,
      shippingMethod,
      couponCode,
    }: {
      customer: CustomerInfo
      items: CheckoutItem[]
      shippingMethod?: string
      couponCode?: string
    } = await req.json()

    // The phone is required: it is how the atelier arranges delivery.
    if (!customer?.email || !customer?.name || !customer?.phone?.trim() || !items?.length) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }

    // Guard against absurd payloads
    if (items.length > 50) {
      return NextResponse.json({ error: 'Too many items' }, { status: 400 })
    }
    // Every piece is one of a kind: each is ordered once, at quantity 1, on
    // a line of its own. The cart already works this way; this stops a
    // hand-made request from ordering the same piece twice.
    const pieces = new Set<string>()
    for (const item of items) {
      if (item.quantity !== 1) {
        return NextResponse.json({ error: 'Each piece can only be ordered once', code: 'invalid_quantity' }, { status: 400 })
      }
      const piece = item.variant_id ?? item.product_id
      if (pieces.has(piece)) {
        return NextResponse.json({ error: 'The same piece appears twice', code: 'invalid_quantity' }, { status: 400 })
      }
      pieces.add(piece)
    }

    const supabase = createServiceClient()

    // Validate prices server-side to prevent tampering
    const productIds = [...new Set(items.map((i) => i.product_id))]
    const { data: products } = await supabase
      .from('products')
      .select('id, price, variants:product_variants(id, price_modifier, stock, is_active)')
      .in('id', productIds)

    if (!products) return NextResponse.json({ error: 'Could not validate products' }, { status: 500 })


    const productMap = Object.fromEntries(products.map((p) => [p.id, p]))

    let total = 0
    const validatedItems: Array<{
      product_id: string
      variant_id: string | null
      product_name: string
      variant_label: string | null
      variant_value: string | null
      price: number
      quantity: number
      image: string | null
    }> = []

    for (const item of items) {
      const product = productMap[item.product_id]
      if (!product) return NextResponse.json({ error: `Product not found: ${item.product_id}`, code: 'unavailable' }, { status: 400 })

      let price = Number(product.price)
      // Filled in later from the full product fetch, once names are known.
      const variantLabel: string | null = null
      const variantValue: string | null = null

      if (item.variant_id) {
        const variant = (product.variants as Array<{ id: string; price_modifier: number; stock: number; is_active: boolean }>)
          .find((v) => v.id === item.variant_id && v.is_active !== false)
        if (!variant) return NextResponse.json({ error: `Variant not available`, code: 'unavailable' }, { status: 400 })
        price += Number(variant.price_modifier)
      }

      total += price * item.quantity
      validatedItems.push({
        product_id: item.product_id,
        variant_id: item.variant_id ?? null,
        product_name: '',
        variant_label: variantLabel,
        variant_value: variantValue,
        price,
        quantity: item.quantity,
        image: null,
      })
    }

    // Fetch full product + variant details for email display
    const { data: fullProducts } = await supabase
      .from('products')
      .select('id, name, images, variants:product_variants(id, label, value, image, images)')
      .in('id', productIds)

    const fullProductMap = Object.fromEntries((fullProducts ?? []).map((p) => [p.id, p]))

    for (const item of validatedItems) {
      const fp = fullProductMap[item.product_id]
      if (!fp) continue
      item.product_name = fp.name
      item.image = fp.images?.[0] ?? null
      if (item.variant_id) {
        const v = (fp.variants as Array<ProductVariant>).find((v) => v.id === item.variant_id)
        if (v) {
          item.variant_label = v.label
          item.variant_value = v.value
          // The order snapshot keeps the variant's lead photo, so the record
          // still shows what was bought even if the gallery changes later.
          item.image = variantImages(v)[0] ?? item.image
        }
      }
    }

    // Re-validate the coupon against server-side prices. The client's preview
    // is never trusted — a forged code or amount is recalculated here.
    let discount = 0
    let appliedCode: string | null = null

    if (couponCode) {
      const { data: coupon } = await supabase
        .from('coupons')
        .select('*')
        .eq('code', normalizeCode(couponCode))
        .maybeSingle()

      const result = checkCoupon((coupon as CouponRow) ?? null, total)
      if (result.valid) {
        discount = result.discount
        appliedCode = normalizeCode(couponCode)
      }
      // An invalid coupon is silently dropped rather than failing the order —
      // the customer still gets their items at full price.
    }

    total = Math.round((total - discount) * 100) / 100

    // Create order
    const country = customer.country?.trim() || null
    const row = {
      customer_name: customer.name,
      customer_email: customer.email,
      customer_phone: customer.phone?.trim() || null,
      address: customer.address,
      city: customer.city,
      postal_code: customer.postal_code,
      notes: customer.notes ?? null,
      shipping_method: shippingMethod ?? 'pickup',
      shipping_fee: 0,
      coupon_code: appliedCode,
      discount_amount: discount,
      total,
    }
    let { data: order, error: orderError } = await supabase
      .from('orders')
      .insert({ ...row, country })
      .select('id')
      .single()

    // Until supabase/migrations/2026-11-18-order-country.sql has run there is
    // no country column. Keep taking orders meanwhile: the country goes on
    // the end of the address instead.
    if (orderError && /country/i.test(orderError.message ?? '')) {
      console.warn('orders.country is missing: run supabase/migrations/2026-11-18-order-country.sql')
      ;({ data: order, error: orderError } = await supabase
        .from('orders')
        .insert({ ...row, address: country ? `${row.address}, ${country}` : row.address })
        .select('id')
        .single())
    }

    if (orderError || !order) {
      console.error('Order insert failed:', orderError)
      return NextResponse.json(
        {
          error: 'Failed to create order',
          // Surfaced outside production so schema mismatches are debuggable.
          detail: process.env.NODE_ENV === 'production' ? undefined : orderError?.message,
        },
        { status: 500 }
      )
    }

    // Insert order items
    const { error: itemsError } = await supabase.from('order_items').insert(
      validatedItems.map((item) => ({ ...item, order_id: order.id }))
    )
    if (itemsError) {
      console.error('Order items insert failed:', itemsError)
    }

    // Count the redemption (best-effort — the order already exists)
    if (appliedCode) {
      const { error: rpcError } = await supabase.rpc('increment_coupon_use', { p_code: appliedCode })
      if (rpcError) console.error('Coupon usage increment failed:', rpcError)
    }

    // Decrement stock for variant items (read then write — best-effort)
    for (const item of validatedItems) {
      if (!item.variant_id) continue
      const { data: v } = await supabase
        .from('product_variants')
        .select('stock')
        .eq('id', item.variant_id)
        .single()
      if (v && v.stock >= item.quantity) {
        await supabase
          .from('product_variants')
          .update({ stock: v.stock - item.quantity })
          .eq('id', item.variant_id)
      }
    }

    // Fetch email template
    const { data: settings } = await supabase
      .from('site_settings')
      .select('email_pending_subject, email_pending_body, copy')
      .eq('id', 1)
      .single()

    const subject = settings?.email_pending_subject ?? 'Recebemos o teu pedido — Jafui Ecobags'
    const bodyText = settings?.email_pending_body ?? 'Obrigada pela tua encomenda! Vamos analisá-la e entraremos em contacto contigo em breve com os próximos passos.'

    const orderTotal = Math.round(total * 100) / 100

    // Send pending email to customer (best-effort)
    try {
      await sendEmail(
        customer.email,
        subject,
        pendingEmail({
          customerName: customer.name,
          orderId: order.id,
          items: validatedItems,
          total: orderTotal,
          discount: discount > 0 ? discount : undefined,
          bodyText,
          text: emailText(settings?.copy),
        })
      )
    } catch (emailErr) {
      console.error('Pending email failed:', emailErr)
    }

    // Notify admin of new order (best-effort)
    const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL ?? '').replace(/\/$/, '')
    const adminEmail = process.env.ADMIN_NOTIFY_EMAIL
    if (adminEmail) {
      try {
        const itemLines = validatedItems
          .map((i) => `${i.product_name}${i.variant_value ? ` — ${i.variant_value}` : ''} ×${i.quantity}`)
          .join('<br>')

        await sendEmail(
          adminEmail,
          `Nova encomenda #${order.id.slice(0, 8).toUpperCase()} — ${customer.name}`,
          `<div style="font-family:Georgia,serif;max-width:600px;margin:0 auto;background:#F7F3EE;padding:40px;">
            <p style="font-size:11px;letter-spacing:4px;text-transform:uppercase;color:#8C7D67;margin-bottom:24px;">Nova Encomenda — Jafui Ecobags</p>
            <table style="width:100%;border-collapse:collapse;margin-bottom:24px;">
              <tr><td style="padding:6px 0;font-size:13px;color:#8C7D67;width:100px;">Cliente</td><td style="font-size:14px;color:#2C2416;">${esc(customer.name)}</td></tr>
              <tr><td style="padding:6px 0;font-size:13px;color:#8C7D67;">Email</td><td style="font-size:14px;color:#2C2416;">${esc(customer.email)}</td></tr>
              ${customer.phone ? `<tr><td style="padding:6px 0;font-size:13px;color:#8C7D67;">Telefone</td><td style="font-size:14px;color:#2C2416;">${esc(customer.phone)}</td></tr>` : ''}
              <tr><td style="padding:6px 0;font-size:13px;color:#8C7D67;">Morada</td><td style="font-size:14px;color:#2C2416;">${esc(customer.address)}, ${esc(customer.city)} ${esc(customer.postal_code)}${country ? `, ${esc(country)}` : ''}</td></tr>
              <tr><td style="padding:6px 0;font-size:13px;color:#8C7D67;">Total</td><td style="font-size:14px;color:#2C2416;font-weight:bold;">${formatPrice(orderTotal)}</td></tr>
            </table>
            <div style="padding:20px;background:#EDE5D8;border:1px solid #D5C5B0;margin-bottom:24px;">
              <p style="font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#8C7D67;margin-bottom:12px;">Artigos</p>
              <p style="font-size:14px;color:#2C2416;line-height:1.8;">${itemLines}</p>
            </div>
            ${customer.notes ? `<p style="font-size:13px;color:#8C7D67;"><strong>Notas:</strong> ${esc(customer.notes)}</p>` : ''}
            <a href="${siteUrl}/admin/orders/${order.id}"
               style="display:inline-block;margin-top:24px;background:#2C2416;color:#F7F3EE;padding:12px 28px;text-decoration:none;font-size:11px;letter-spacing:3px;text-transform:uppercase;">
              Ver Encomenda
            </a>
          </div>`
        )
      } catch (adminEmailErr) {
        console.error('Admin notification failed:', adminEmailErr)
      }
    }

    return NextResponse.json({ orderId: order.id })
  } catch (err) {
    console.error('Order creation error:', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
