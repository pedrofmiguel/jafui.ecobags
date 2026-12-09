import { NextRequest, NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/service'
import { sendEmail } from '@/lib/resend'
import { pendingEmail, emailText, emailSubject } from '@/lib/email-templates'
import { linesInLanguage } from '@/lib/order-email'
import { getLocale } from '@/lib/i18n/server'
import { checkCoupon, normalizeCode } from '@/lib/coupons'
import { isSoldOut, variantAvailable, variantImages } from '@/lib/products'
import type { Coupon as CouponRow, ProductVariant } from '@/types'
import { formatPrice } from '@/lib/format'
import { isCountryCode } from '@/lib/countries'
import { addressLine, checkAddress, regionLabel } from '@/lib/address'
import { normaliseCopy } from '@/lib/copy'
import {
  ARRANGE_BY_EMAIL,
  marketDaysFrom,
  pickupChoiceText,
  upcomingMarkets,
  type PickupChoice,
} from '@/lib/market-days'

function esc(s: string) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

type Db = ReturnType<typeof createServiceClient>

/** A product as the stock check reads it. `stock` is absent before the 2026-11-19 migration. */
interface StockProduct {
  id: string
  price: number
  is_active: boolean
  stock?: number
  variants: Array<{ id: string; price_modifier: number; stock: number; is_active: boolean }>
}

/** A piece this order took, and the stock it had, so it can be put back. */
interface Taken {
  table: 'products' | 'product_variants'
  id: string
  stock: number
}

/** The checkout shows its own "no longer available" words for this code. */
function unavailable(reason: string) {
  return NextResponse.json({ error: reason, code: 'unavailable' }, { status: 409 })
}

/**
 * Takes one piece: the variant's, or the product's own when it has no
 * variants. Only succeeds if the stock is still what was read, so of two
 * customers ordering the last piece at once, one gets it and the other is
 * told it is gone. A variant left with none is switched off.
 *
 * Returns null when the piece is gone, and 'untracked' for a product
 * without variants on a database that has no products.stock yet.
 */
async function takePiece(
  db: Db,
  product: StockProduct,
  variantId: string | null
): Promise<Taken | 'untracked' | null> {
  if (variantId) {
    const v = product.variants.find((x) => x.id === variantId)
    if (!v) return null
    const left = v.stock - 1
    const { data, error } = await db
      .from('product_variants')
      .update({ stock: left, is_active: left > 0 })
      .eq('id', v.id)
      .eq('stock', v.stock)
      .eq('is_active', true)
      .select('id')
    if (error) console.error('Taking variant stock failed:', error)
    return data?.length ? { table: 'product_variants', id: v.id, stock: v.stock } : null
  }

  if (typeof product.stock !== 'number') return 'untracked'
  const { data, error } = await db
    .from('products')
    .update({ stock: product.stock - 1 })
    .eq('id', product.id)
    .eq('stock', product.stock)
    .select('id')
  if (error) console.error('Taking product stock failed:', error)
  return data?.length ? { table: 'products', id: product.id, stock: product.stock } : null
}

/** Returns pieces taken for an order that did not go through. */
async function putBack(db: Db, taken: Taken[]) {
  for (const t of taken) {
    const back = t.table === 'product_variants' ? { stock: t.stock, is_active: true } : { stock: t.stock }
    // Only if nothing has changed it since; otherwise the backoffice's
    // newer number stands.
    const { error } = await db.from(t.table).update(back).eq('id', t.id).eq('stock', t.stock - 1)
    if (error) console.error(`Putting stock back failed (${t.table} ${t.id}):`, error)
  }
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
  /** State, province...: only where the country's addresses have one. */
  region?: string
  notes?: string
}

export async function POST(req: NextRequest) {
  try {
    const {
      customer,
      items,
      shippingMethod,
      couponCode,
      pickupMarketId,
    }: {
      customer: CustomerInfo
      items: CheckoutItem[]
      shippingMethod?: string
      couponCode?: string
      /** Hand delivery: the id of the market chosen, or ARRANGE_BY_EMAIL. */
      pickupMarketId?: string
    } = await req.json()

    // The phone is required: it is how the atelier arranges delivery.
    if (!customer?.email || !customer?.name || !customer?.phone?.trim() || !items?.length) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }
    // A parcel needs somewhere to go: a country from the list (a code, "PT",
    // which shipping zones key on) and an address that has what that
    // country's addresses need, checked by the same rules as the checkout
    // (lib/address.ts). It comes back as it is stored.
    if (shippingMethod === 'mail') {
      const checked = isCountryCode(customer.country) ? checkAddress(customer.country, customer) : null
      if (!checked) {
        return NextResponse.json({ error: 'Missing or invalid delivery address', code: 'address' }, { status: 400 })
      }
      Object.assign(customer, checked)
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

    // The settings: the markets now, and later the emails' texts (Textos →
    // Emails). `*`: the older subject and message columns still count where
    // nothing newer was saved.
    const { data: settings } = await supabase.from('site_settings').select('*').eq('id', 1).single()

    // Hand delivery: the market she chose, checked against the list as it is
    // now (Localizações), before any piece is set aside. The checkout sends
    // one only when there were markets to choose from: without, or from a
    // page opened before the list existed, it is arranged by email, as
    // before. A market that has passed or left the list since the page
    // opened is refused, so she can choose again; when no market is left at
    // all, it is arranged by email.
    let pickup: PickupChoice | null = null
    if (shippingMethod !== 'mail' && typeof pickupMarketId === 'string' && pickupMarketId) {
      const upcoming = upcomingMarkets(marketDaysFrom(normaliseCopy(settings?.copy)))
      const market = upcoming.find((m) => m.id === pickupMarketId)
      if (market) pickup = market
      else if (pickupMarketId === ARRANGE_BY_EMAIL || !upcoming.length) pickup = { id: ARRANGE_BY_EMAIL }
      else return NextResponse.json({ error: 'That market is no longer available', code: 'market' }, { status: 400 })
    }

    // Validate prices and stock server-side to prevent tampering. `*` rather
    // than named columns: products.stock only exists once
    // migrations/2026-11-19-stock-sells-out.sql has run.
    const productIds = [...new Set(items.map((i) => i.product_id))]
    const { data: products } = await supabase
      .from('products')
      .select('*, variants:product_variants(id, price_modifier, stock, is_active)')
      .in('id', productIds)

    if (!products) return NextResponse.json({ error: 'Could not validate products' }, { status: 500 })

    const productMap: Record<string, StockProduct> = Object.fromEntries(
      (products as StockProduct[]).map((p) => [p.id, p])
    )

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
      if (!product || product.is_active === false) return unavailable(`Product not available: ${item.product_id}`)

      let price = Number(product.price)
      // Filled in later from the full product fetch, once names are known.
      const variantLabel: string | null = null
      const variantValue: string | null = null

      const variants = product.variants ?? []
      if (variants.length) {
        // A product with variants is bought as one of them, never on its
        // own: without this, leaving the variant out would buy a product
        // whose every variant is sold.
        const variant = item.variant_id ? variants.find((v) => v.id === item.variant_id) : undefined
        if (!variant || !variantAvailable(variant)) return unavailable('Variant sold out')
        price += Number(variant.price_modifier)
      } else if (item.variant_id || isSoldOut({ variants: [], stock: product.stock })) {
        return unavailable('Product sold out')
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

    // Take the pieces before the order exists, so two customers can never
    // both get the last one. If one is gone, the pieces already taken go
    // back and the customer is told.
    const taken: Taken[] = []
    for (const item of validatedItems) {
      const piece = await takePiece(supabase, productMap[item.product_id], item.variant_id)
      if (piece === null) {
        await putBack(supabase, taken)
        return unavailable('Sold out while ordering')
      }
      if (piece !== 'untracked') taken.push(piece)
    }

    // Create order
    const country = shippingMethod === 'mail' && isCountryCode(customer.country) ? customer.country : null
    const region = country && customer.region ? customer.region : null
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
    // Columns a database may not have yet, each with the migration that adds
    // it. Until it has run, orders keep coming in: the value is written onto
    // the city (the state) or the address (the country) instead.
    const migrations = {
      country: 'supabase/migrations/2026-11-18-order-country.sql',
      region: 'supabase/migrations/2026-11-21-shipping-zones.sql',
      locale: 'supabase/migrations/2026-11-29-order-locale.sql',
      pickup_market: 'supabase/migrations/2026-12-09-order-pickup-market.sql',
    } as const
    // The language she shopped in, from the site's (the PT / EN switch):
    // every email about this order goes out in it. Without the column, the
    // emails go out in Portuguese, as before.
    const locale = await getLocale()
    const optional: Partial<Record<keyof typeof migrations, string | PickupChoice | null>> = { country, region, locale }
    // Only on a hand-delivered order with a market: a posted one leaves it empty.
    if (pickup) optional.pickup_market = pickup
    const insert = () => supabase.from('orders').insert({ ...row, ...optional }).select('id').single()
    let { data: order, error: orderError } = await insert()
    // The error names one missing column at a time.
    for (let tries = 0; orderError && tries < Object.keys(migrations).length; tries++) {
      const message = orderError.message ?? ''
      const column = (Object.keys(optional) as Array<keyof typeof migrations>).find((c) =>
        new RegExp(`\\b${c}\\b`, 'i').test(message)
      )
      if (!column) break
      console.warn(`orders.${column} is missing: run ${migrations[column]}`)
      const value = optional[column]
      delete optional[column]
      if (typeof value === 'string' && column === 'region') row.city = [row.city, regionLabel(country, value)].filter(Boolean).join(', ')
      if (typeof value === 'string' && column === 'country') row.address = addressLine({ address: row.address, country: value })
      if (value && typeof value === 'object' && column === 'pickup_market') {
        row.notes = [row.notes, `Levantamento: ${pickupChoiceText(value, 'pt', 'a combinar por email')}`].filter(Boolean).join('\n\n')
      }
      ;({ data: order, error: orderError } = await insert())
    }

    if (orderError || !order) {
      console.error('Order insert failed:', orderError)
      // No order, so nobody bought them.
      await putBack(supabase, taken)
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

    // In her language only when the order could keep it: otherwise every
    // later email would come in Portuguese after an English first one.
    const emailLocale = 'locale' in optional ? locale : 'pt'
    const text = emailText(settings, emailLocale)

    const orderTotal = Math.round(total * 100) / 100

    // Send pending email to customer (best-effort)
    try {
      await sendEmail(
        customer.email,
        emailSubject(text.pendingSubject, order.id, customer.name),
        pendingEmail({
          customerName: customer.name,
          orderId: order.id,
          items: await linesInLanguage(supabase, validatedItems, emailLocale),
          total: orderTotal,
          discount: discount > 0 ? discount : undefined,
          pickup,
          text,
          locale: emailLocale,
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
          .map((i) => `${i.product_name}${i.variant_value ? ` (${i.variant_value})` : ''} ×${i.quantity}`)
          .join('<br>')

        await sendEmail(
          adminEmail,
          `Nova encomenda #${order.id.slice(0, 8).toUpperCase()}: ${customer.name}`,
          `<div style="font-family:Georgia,serif;max-width:600px;margin:0 auto;background:#F7F3EE;padding:40px;">
            <p style="font-size:11px;letter-spacing:4px;text-transform:uppercase;color:#8C7D67;margin-bottom:24px;">Nova Encomenda | Jafui Ecobags</p>
            <table style="width:100%;border-collapse:collapse;margin-bottom:24px;">
              <tr><td style="padding:6px 0;font-size:13px;color:#8C7D67;width:100px;">Cliente</td><td style="font-size:14px;color:#2C2416;">${esc(customer.name)}</td></tr>
              <tr><td style="padding:6px 0;font-size:13px;color:#8C7D67;">Email</td><td style="font-size:14px;color:#2C2416;">${esc(customer.email)}</td></tr>
              ${customer.phone ? `<tr><td style="padding:6px 0;font-size:13px;color:#8C7D67;">Telefone</td><td style="font-size:14px;color:#2C2416;">${esc(customer.phone)}</td></tr>` : ''}
              <tr><td style="padding:6px 0;font-size:13px;color:#8C7D67;">Morada</td><td style="font-size:14px;color:#2C2416;">${shippingMethod === 'mail' ? esc(addressLine({ ...customer, country, region })) : `Entrega em mãos${pickup ? `: ${esc(pickupChoiceText(pickup, 'pt', 'a combinar por email'))}` : ' (Porto)'}`}</td></tr>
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
