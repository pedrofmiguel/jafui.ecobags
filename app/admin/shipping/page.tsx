import { createClient } from '@/lib/supabase/server'
import { ShippingManager } from './ShippingManager'
import { DEFAULT_PACKAGING_WEIGHT_G } from '@/lib/shipping'
import type { ProductCategory, ShippingRate } from '@/types'

export default async function AdminShippingPage() {
  const supabase = await createClient()

  const [{ data: categories }, { data: rates }, { data: settings }] = await Promise.all([
    supabase.from('product_categories').select('*').order('sort_order'),
    supabase.from('shipping_rates').select('*').order('max_weight_g'),
    supabase.from('site_settings').select('shipping_packaging_weight_g').eq('id', 1).single(),
  ])

  return (
    <div>
      <h1 className="text-xl font-semibold text-[#0D0D0D] mb-1">Envios</h1>
      <p className="text-sm text-gray-400 mb-8">
        Pesos dos produtos e tarifas usadas para calcular o custo de envio.
      </p>
      <ShippingManager
        initialCategories={(categories ?? []) as ProductCategory[]}
        initialRates={(rates ?? []) as ShippingRate[]}
        initialPackagingWeight={
          settings?.shipping_packaging_weight_g ?? DEFAULT_PACKAGING_WEIGHT_G
        }
      />
    </div>
  )
}
