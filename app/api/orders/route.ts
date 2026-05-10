import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { sendEmail } from '@/lib/resend'
import { pendingEmail } from '@/lib/email-templates'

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
  notes?: string
}

export async function POST(req: NextRequest) {
  try {
    const { customer, items }: { customer: CustomerInfo; items: CheckoutItem[] } = await req.json()

    if (!customer?.email || !customer?.name || !items?.length) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }

    const supabase = await createClient()

    // Validate prices server-side to prevent tampering
    const productIds = [...new Set(items.map((i) => i.product_id))]
    const { data: products } = await supabase
      .from('products')
      .select('id, price, variants:product_variants(id, price_modifier, stock)')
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
      if (!product) return NextResponse.json({ error: `Product not found: ${item.product_id}` }, { status: 400 })

      let price = Number(product.price)
      let variantLabel: string | null = null
      let variantValue: string | null = null

      if (item.variant_id) {
        const variant = (product.variants as Array<{ id: string; price_modifier: number; stock: number }>)
          .find((v) => v.id === item.variant_id)
        if (!variant) return NextResponse.json({ error: `Variant not found` }, { status: 400 })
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
      .select('id, name, images, variants:product_variants(id, label, value, image)')
      .in('id', productIds)

    const fullProductMap = Object.fromEntries((fullProducts ?? []).map((p) => [p.id, p]))

    for (const item of validatedItems) {
      const fp = fullProductMap[item.product_id]
      if (!fp) continue
      item.product_name = fp.name
      item.image = fp.images?.[0] ?? null
      if (item.variant_id) {
        const v = (fp.variants as Array<{ id: string; label: string; value: string; image?: string }>)
          .find((v) => v.id === item.variant_id)
        if (v) {
          item.variant_label = v.label
          item.variant_value = v.value
          item.image = v.image ?? item.image
        }
      }
    }

    // Create order
    const { data: order, error: orderError } = await supabase
      .from('orders')
      .insert({
        customer_name: customer.name,
        customer_email: customer.email,
        customer_phone: customer.phone ?? null,
        address: customer.address,
        city: customer.city,
        postal_code: customer.postal_code,
        notes: customer.notes ?? null,
        total: Math.round(total * 100) / 100,
      })
      .select('id')
      .single()

    if (orderError || !order) {
      return NextResponse.json({ error: 'Failed to create order' }, { status: 500 })
    }

    // Insert order items
    await supabase.from('order_items').insert(
      validatedItems.map((item) => ({ ...item, order_id: order.id }))
    )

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
      .select('email_pending_subject, email_pending_body')
      .eq('id', 1)
      .single()

    const subject = settings?.email_pending_subject ?? 'Your order is waiting for approval'
    const bodyText = settings?.email_pending_body ?? 'Thank you for your order! We will review it and contact you within 24 hours.'

    // Send pending email (best-effort — don't fail the order if email fails)
    try {
      await sendEmail(
        customer.email,
        subject,
        pendingEmail({
          customerName: customer.name,
          orderId: order.id,
          items: validatedItems,
          total: Math.round(total * 100) / 100,
          bodyText,
        })
      )
    } catch (emailErr) {
      console.error('Pending email failed:', emailErr)
    }

    return NextResponse.json({ orderId: order.id })
  } catch (err) {
    console.error('Order creation error:', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
