'use client'

import type { Tag } from '@/types'

interface CategoryFilterProps {
  tags: Tag[]
  selected: string | null
  onChange: (slug: string | null) => void
}

export function CategoryFilter({ tags, selected, onChange }: CategoryFilterProps) {
  return (
    <div className="flex flex-wrap gap-2">
      <button
        onClick={() => onChange(null)}
        className={`px-3 py-1 text-[10px] tracking-widest uppercase border transition-colors ${
          selected === null
            ? 'bg-ink text-[#F7F3EE] border-ink'
            : 'bg-transparent text-ink border-[#A89880] hover:border-ink'
        }`}
      >
        All
      </button>
      {tags.map((tag) => (
        <button
          key={tag.id}
          onClick={() => onChange(selected === tag.slug ? null : tag.slug)}
          className={`px-3 py-1 text-[10px] tracking-widest uppercase border transition-colors ${
            selected === tag.slug
              ? 'bg-ink text-[#F7F3EE] border-ink'
              : 'bg-transparent text-ink border-[#A89880] hover:border-ink'
          }`}
        >
          {tag.name}
        </button>
      ))}
    </div>
  )
}
