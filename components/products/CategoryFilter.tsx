'use client'

import type { Tag } from '@/types'
import { useT } from '@/components/i18n/I18nProvider'

interface CategoryFilterProps {
  tags: Tag[]
  selected: string | null
  onChange: (slug: string | null) => void
}

/**
 * Plain type, not chips. The boxed pills this replaced drew more attention
 * than the products they filter, which on a catalogue is the wrong way round.
 * Selection is carried by ink weight and a rule under the word, the same
 * device the header uses for the current page.
 */
export function CategoryFilter({ tags, selected, onChange }: CategoryFilterProps) {
  const { t } = useT()

  const item = (active: boolean) =>
    [
      'relative text-[13px] leading-none pb-1 transition-[color,scale] duration-150 active:scale-[0.96]',
      active ? 'text-ink' : 'text-ink-muted hover:text-ink',
    ].join(' ')

  const rule = (active: boolean) =>
    [
      'pointer-events-none absolute left-0 -bottom-px h-px w-full bg-current origin-left',
      'transition-transform duration-200 ease-[cubic-bezier(0.2,0,0,1)] motion-reduce:transition-none',
      active ? 'scale-x-100' : 'scale-x-0 group-hover:scale-x-100',
    ].join(' ')

  if (tags.length === 0) return null

  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
      <button onClick={() => onChange(null)} className={`group ${item(selected === null)}`}>
        {t.shop.all}
        <span aria-hidden className={rule(selected === null)} />
      </button>

      {tags.map((tag) => (
        <button
          key={tag.id}
          onClick={() => onChange(selected === tag.slug ? null : tag.slug)}
          className={`group ${item(selected === tag.slug)}`}
        >
          {tag.name}
          <span aria-hidden className={rule(selected === tag.slug)} />
        </button>
      ))}
    </div>
  )
}
