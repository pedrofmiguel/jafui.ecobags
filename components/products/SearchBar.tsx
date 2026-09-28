'use client'

import { Search, X } from 'lucide-react'
import { useT } from '@/components/i18n/I18nProvider'

interface SearchBarProps {
  value: string
  onChange: (v: string) => void
}

/**
 * A rule, not a box. The filled field this replaced was the only opaque
 * surface on an otherwise white page, which made searching look like the
 * page's main action rather than a tool for when the grid gets long.
 */
export function SearchBar({ value, onChange }: SearchBarProps) {
  const { t } = useT()

  return (
    <div className="relative w-full sm:w-64 group">
      <Search
        size={14}
        strokeWidth={1.5}
        aria-hidden
        className="absolute left-0 top-1/2 -translate-y-1/2 text-ink-faint group-focus-within:text-ink-muted transition-colors duration-150"
      />
      <input
        type="text"
        placeholder={t.shop.search}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full bg-transparent border-0 border-b border-border focus:border-ink pl-6 pr-6 pb-1.5 text-[13px] text-ink placeholder:text-ink-faint outline-none transition-colors duration-150"
      />

      {/* Kept mounted and cross-faded: conditionally rendering it made the
          control flicker on every keystroke that emptied the field. */}
      <button
        onClick={() => onChange('')}
        aria-label={t.shop.clearSearch}
        tabIndex={value ? 0 : -1}
        aria-hidden={!value}
        className={`absolute right-0 top-1/2 -translate-y-1/2 text-ink-muted hover:text-ink transition-[opacity,scale,filter,color] duration-200 ease-[cubic-bezier(0.2,0,0,1)] motion-reduce:transition-none ${
          value
            ? 'opacity-100 scale-100 blur-0 pointer-events-auto'
            : 'opacity-0 scale-25 blur-[4px] pointer-events-none'
        }`}
      >
        <X size={13} strokeWidth={1.5} />
      </button>
    </div>
  )
}
