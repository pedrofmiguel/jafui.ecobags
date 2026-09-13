'use client'

import type { Tag } from '@/types'
import { useT } from '@/components/i18n/I18nProvider'

interface CategoryFilterProps {
  tags: Tag[]
  selected: string | null
  onChange: (slug: string | null) => void
}

/**
 * A single row now. Coleções became their own section, so the second row -
 * which grouped tags by type - had nothing left to separate.
 */
export function CategoryFilter({ tags, selected, onChange }: CategoryFilterProps) {
  const { t } = useT()

  const chip = (active: boolean) =>
    [
      'px-3 py-1 text-[10px] tracking-widest uppercase border transition-colors',
      active
        ? 'bg-ink text-[#F7F3EE] border-ink'
        : 'bg-transparent text-ink border-[#A89880] hover:border-ink',
    ].join(' ')

  if (tags.length === 0) return null

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-[10px] tracking-widest uppercase text-[#8C7D67] mr-1">
        {t.shop.productTypes}
      </span>
      <button onClick={() => onChange(null)} className={chip(selected === null)}>
        {t.shop.all}
      </button>
      {tags.map((tag) => (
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
}
