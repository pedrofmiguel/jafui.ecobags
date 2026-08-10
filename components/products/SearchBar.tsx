'use client'

import { Search, X } from 'lucide-react'
import { useT } from '@/components/i18n/I18nProvider'

interface SearchBarProps {
  value: string
  onChange: (v: string) => void
}

export function SearchBar({ value, onChange }: SearchBarProps) {
  const { t } = useT()

  return (
    <div className="relative w-full max-w-sm">
      <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8C7D67]" />
      <input
        type="text"
        placeholder={t.shop.search}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full pl-9 pr-8 py-2 text-xs tracking-wide bg-[#D5C5B0] border border-transparent focus:border-[#A89880] rounded-none outline-none text-ink placeholder:text-[#A89880] transition-colors"
      />
      {value && (
        <button
          onClick={() => onChange('')}
          aria-label={t.shop.clearSearch}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8C7D67] hover:text-ink transition-colors"
        >
          <X size={12} />
        </button>
      )}
    </div>
  )
}
