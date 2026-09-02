'use client'

import type { Tag, TagType } from '@/types'
import { useT } from '@/components/i18n/I18nProvider'

interface CategoryFilterProps {
  tags: Tag[]
  selected: string | null
  onChange: (slug: string | null) => void
}

const GROUPS: TagType[] = ['collection', 'product_type']

export function CategoryFilter({ tags, selected, onChange }: CategoryFilterProps) {
  const { t } = useT()

  const chip = (active: boolean) =>
    `px-3 py-1 text-[10px] tracking-widest uppercase border transition-colors ${
      active
        ? 'bg-ink text-[#F7F3EE] border-ink'
        : 'bg-transparent text-ink border-[#A89880] hover:border-ink'
    }`

  const label: Record<TagType, string> = {
    collection: t.shop.collections,
    product_type: t.shop.productTypes,
  }

  return (
    <div className="flex flex-col gap-3">
      {GROUPS.map((group) => {
        // Tags created before the type existed default to product_type.
        const inGroup = tags.filter((tag) => (tag.type ?? 'product_type') === group)
        if (inGroup.length === 0) return null

        return (
          <div key={group} className="flex flex-wrap items-center gap-2">
            <span className="text-[10px] tracking-widest uppercase text-[#8C7D67] mr-1">
              {label[group]}
            </span>
            {/* "All" clears the filter entirely, so it only needs to appear once. */}
            {group === GROUPS.find((g) => tags.some((tag) => (tag.type ?? 'product_type') === g)) && (
              <button onClick={() => onChange(null)} className={chip(selected === null)}>
                {t.shop.all}
              </button>
            )}
            {inGroup.map((tag) => (
              <button
                key={tag.id}
                onClick={() => onChange(selected === tag.slug ? null : tag.slug)}
                className={chip(selected === tag.slug)}
              >
                {tag.name}
              </button>
            ))}
          </div>
        )
      })}
    </div>
  )
}
