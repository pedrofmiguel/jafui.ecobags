'use client'

import { useEffect, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Search, X } from 'lucide-react'

/**
 * The search above the orders: by number (#A1B2C3D4, as the customer quotes
 * it), name, email or phone, as she types. It lives in the address (?q=), so
 * the status tabs keep it, and back and reload work. The list itself is
 * filtered on the server (lib/orders.ts, orderSearchFilter).
 */
export function OrderSearch({ query, status }: { query: string; status: string }) {
  const router = useRouter()
  const [value, setValue] = useState(query)
  const [pending, startTransition] = useTransition()
  // The last search sent to the address, and the address's own as last seen.
  const [sent, setSent] = useState(query)
  const [seen, setSeen] = useState(query)

  // The address changed without her typing (a link that clears the search,
  // the back button): the box follows it. Her own searches coming back are
  // left alone, so nothing typed since is lost.
  if (query !== seen) {
    setSeen(query)
    if (query !== sent) {
      setSent(query)
      setValue(query)
    }
  }

  // A moment after she stops typing, so each key is not a search.
  useEffect(() => {
    const q = value.trim()
    if (q === sent) return
    const timer = setTimeout(() => {
      setSent(q)
      const params = new URLSearchParams()
      if (status !== 'all') params.set('status', status)
      if (q) params.set('q', q)
      const href = params.size ? `/admin/orders?${params}` : '/admin/orders'
      startTransition(() => router.replace(href, { scroll: false }))
    }, 300)
    return () => clearTimeout(timer)
  }, [value, sent, status, router])

  return (
    <div className="relative mb-4 max-w-md">
      <label htmlFor="order-search" className="sr-only">
        Procurar encomendas
      </label>
      <Search size={15} aria-hidden className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
      <input
        id="order-search"
        type="search"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Escape') setValue('')
        }}
        placeholder="Procurar por nº (#A1B2C3D4), nome, email ou telefone"
        autoComplete="off"
        spellCheck={false}
        className={`w-full h-10 pl-9 pr-9 text-sm text-[#0D0D0D] bg-white border border-gray-200 rounded-sm placeholder:text-gray-500 focus:outline-none focus:border-[#0D0D0D] transition-[border-color,opacity] [&::-webkit-search-cancel-button]:hidden ${
          pending ? 'opacity-70' : ''
        }`}
      />
      {value && (
        <button
          type="button"
          onClick={() => setValue('')}
          aria-label="Limpar pesquisa"
          className="absolute right-0 top-0 h-10 w-10 flex items-center justify-center text-gray-500 hover:text-[#0D0D0D] transition-colors"
        >
          <X size={14} />
        </button>
      )}
    </div>
  )
}
