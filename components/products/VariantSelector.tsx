'use client'

import type { ProductVariant } from '@/types'

interface VariantSelectorProps {
  variants: ProductVariant[]
  selected: ProductVariant | null
  onChange: (v: ProductVariant) => void
}

export function VariantSelector({ variants, selected, onChange }: VariantSelectorProps) {
  const byType = variants.reduce<Record<string, ProductVariant[]>>((acc, v) => {
    acc[v.type] = [...(acc[v.type] ?? []), v]
    return acc
  }, {})

  if (Object.keys(byType).length === 0) return null

  return (
    <div className="space-y-4">
      {Object.entries(byType).map(([type, items]) => (
        <div key={type}>
          <p className="text-[10px] tracking-widest uppercase text-[#8C7D67] mb-2 capitalize">
            {type}
          </p>
          <div className="flex flex-wrap gap-2">
            {items.map((v) => {
              const isSelected = selected?.id === v.id
              const outOfStock = v.stock === 0
              return (
                <button
                  key={v.id}
                  onClick={() => !outOfStock && onChange(v)}
                  disabled={outOfStock}
                  className={`px-3 py-1.5 text-xs border transition-colors ${
                    isSelected
                      ? 'bg-ink text-[#F7F3EE] border-ink'
                      : outOfStock
                      ? 'opacity-30 cursor-not-allowed border-[#A89880] text-ink'
                      : 'border-[#A89880] text-ink hover:border-ink'
                  }`}
                >
                  {v.label}
                  {v.price_modifier > 0 && (
                    <span className="ml-1 text-[#8C7D67]">+€{v.price_modifier.toFixed(2)}</span>
                  )}
                </button>
              )
            })}
          </div>
        </div>
      ))}
    </div>
  )
}
