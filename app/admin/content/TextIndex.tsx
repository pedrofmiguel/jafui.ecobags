'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { ArrowRight, Search } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { SECTIONS } from '@/app/about/AboutContent'
import { ABOUT_SLIDES, HOW_IT_WORKS_DEFAULTS, textAt, type LocalisedCopy } from '@/lib/copy'
import { HERO_PIECES, STATEMENT_SLOTS } from '@/lib/home-photos'
import { TEXT_AREAS, TEXT_GROUPS, TEXT_PAGES, type TextPage } from '@/lib/text-fields'
import type { Dictionary, Locale } from '@/lib/i18n/dictionaries'
import { adminInput as inputClass } from '../adminStyles'
import { fieldAnchor, fold, textOriginal, textValue } from './text-helpers'

/** One thing the search can find: a text, a Sobre section, a subpage. */
interface Entry {
  page: TextPage
  /** What it is, in the subpage's words. */
  label: string
  /** The box or part of the subpage it sits in, when there is one. */
  context?: string
  /** Its wording now, to recognise it by. */
  preview?: string
  /** Where on the subpage it is. */
  anchor?: string
  haystack: string
}

/** Every bit of text inside a value, for the search. */
function strings(value: unknown): string[] {
  if (typeof value === 'string') return [value]
  if (Array.isArray(value)) return value.flatMap(strings)
  if (value && typeof value === 'object') return Object.values(value).flatMap(strings)
  return []
}

function entriesFor(
  copy: LocalisedCopy,
  howItWorks: Record<Locale, unknown>,
  defaults: Record<Locale, Dictionary>
): Entry[] {
  const entries: Entry[] = []
  const add = (entry: Omit<Entry, 'haystack'>, ...texts: unknown[]) =>
    entries.push({ ...entry, haystack: fold(strings([entry.label, entry.context, ...texts]).join(' ')) })

  for (const page of TEXT_PAGES) {
    add({ page, label: page.title, preview: page.summary }, page.summary)
    for (const block of page.blocks) {
      const group = TEXT_GROUPS.find((g) => g.id === block)
      if (group) {
        for (const field of group.fields) {
          const value = textValue(group, field, copy, 'pt')
          const original = textOriginal(group, field, defaults, 'pt')
          add(
            {
              page,
              label: field.label,
              context: field.part?.title ?? (page.blocks.length > 1 ? group.title : undefined),
              preview: value || original,
              anchor: fieldAnchor(field.key),
            },
            group.title,
            original,
            value,
            // The English, so a text can be found by either wording.
            group.scope === 'shared' ? [] : [textValue(group, field, copy, 'en'), textOriginal(group, field, defaults, 'en')]
          )
        }
      } else if (block === 'sobre') {
        add(
          {
            page,
            label: 'Linha pequena por baixo do número da secção',
            preview: copy.pt?.text?.['home.eyebrow'] || textAt(defaults.pt, 'home.eyebrow'),
            anchor: fieldAnchor('home.eyebrow'),
          },
          copy.en?.text?.['home.eyebrow']
        )
        for (const slide of ABOUT_SLIDES) {
          const section = SECTIONS.find((s) => s.id === slide.id)
          // Her words for it (not the photographs' addresses or shop links).
          const own = (l: Locale) => {
            const s = copy[l]?.about?.[slide.id]
            return s && [s.title, s.body, s.cards, s.items, s.stat, s.cite, s.captions]
          }
          add(
            { page, label: slide.name, preview: copy.pt?.about?.[slide.id]?.title || section?.title, anchor: `sobre-${slide.id}` },
            section && [section.title, section.body, section.cards, section.items, section.stat, section.cite],
            own('pt'),
            own('en')
          )
        }
      } else if (block === 'como-funciona') {
        add({ page, label: 'Os passos e os textos da página', anchor: 'como-funciona' }, HOW_IT_WORKS_DEFAULTS, howItWorks)
      } else if (block === 'inicial-fotos') {
        add(
          { page, label: 'Fotografias', preview: 'As peças à volta do título e as três dentro da frase', anchor: 'inicial-fotos' },
          'fotografias fotos imagens',
          [...HERO_PIECES, ...STATEMENT_SLOTS].map((p) => `${p.name} ${p.hint}`)
        )
      }
    }
  }
  return entries
}

/**
 * Textos: the list of its subpages, one per page of the site, and a search
 * across every text that goes straight to where it is.
 */
export function TextIndex({
  copy,
  howItWorks,
  defaults,
}: {
  copy: LocalisedCopy
  howItWorks: Record<Locale, unknown>
  defaults: Record<Locale, Dictionary>
}) {
  const [search, setSearch] = useState('')
  const entries = useMemo(() => entriesFor(copy, howItWorks, defaults), [copy, howItWorks, defaults])

  const query = fold(search.trim())
  const found = query ? entries.filter((e) => e.haystack.includes(query)) : []
  // Grouped by subpage, in the list's order.
  const byPage = TEXT_PAGES.map((page) => ({ page, hits: found.filter((e) => e.page === page) })).filter(
    (p) => p.hits.length > 0
  )

  return (
    <div className="max-w-3xl pb-24">
      <div className="relative mb-10">
        <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
        <Input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Procurar um texto (por exemplo: cesto, cupão, Instagram)"
          aria-label="Procurar um texto"
          className={`${inputClass} h-11 pl-9`}
        />
      </div>

      {query ? (
        byPage.length === 0 ? (
          <p className="text-[13px] text-gray-600">Nenhum texto tem &ldquo;{search.trim()}&rdquo;.</p>
        ) : (
          <div className="space-y-8">
            {byPage.map(({ page, hits }) => (
              <section key={page.slug}>
                <h2 className="text-[11px] font-bold uppercase tracking-wide text-gray-600 mb-2">{page.title}</h2>
                <ul className="bg-white border border-gray-200 rounded-sm divide-y divide-gray-100">
                  {hits.slice(0, 12).map((hit, i) => (
                    <li key={i}>
                      <Link
                        href={`/admin/content/${page.slug}${hit.anchor ? `#${hit.anchor}` : ''}`}
                        className="flex items-start justify-between gap-4 px-4 py-3 hover:bg-gray-50 transition-colors"
                      >
                        <span className="min-w-0">
                          <span className="block text-sm text-[#0D0D0D]">
                            {hit.context && <span className="text-gray-500">{hit.context} › </span>}
                            {hit.label}
                          </span>
                          {hit.preview && (
                            <span className="block text-[13px] text-gray-600 truncate">{hit.preview}</span>
                          )}
                        </span>
                        <ArrowRight size={14} className="mt-1 flex-shrink-0 text-gray-400" aria-hidden />
                      </Link>
                    </li>
                  ))}
                </ul>
                {hits.length > 12 && (
                  <p className="text-xs text-gray-500 mt-1.5">
                    E mais {hits.length - 12}.{' '}
                    <Link href={`/admin/content/${page.slug}`} className="underline hover:text-[#0D0D0D]">
                      Abrir {page.title}
                    </Link>
                  </p>
                )}
              </section>
            ))}
          </div>
        )
      ) : (
        <div className="space-y-10">
          {TEXT_AREAS.map((area) => (
            <section key={area.id}>
              <h2 className="text-[11px] font-bold uppercase tracking-wide text-gray-600 mb-3">{area.title}</h2>
              <div className="grid gap-3 sm:grid-cols-2">
                {TEXT_PAGES.filter((p) => p.area === area.id).map((page) => (
                  <Link
                    key={page.slug}
                    href={`/admin/content/${page.slug}`}
                    className="group flex items-start justify-between gap-4 p-4 bg-white border border-gray-200 rounded-sm hover:border-[#0D0D0D] transition-colors"
                  >
                    <span>
                      <span className="block text-sm font-semibold text-[#0D0D0D]">{page.title}</span>
                      <span className="block text-[13px] text-gray-600 mt-1 leading-snug">{page.summary}</span>
                    </span>
                    <ArrowRight
                      size={16}
                      className="mt-0.5 flex-shrink-0 text-gray-400 group-hover:text-[#0D0D0D] group-hover:translate-x-0.5 transition-[color,translate]"
                      aria-hidden
                    />
                  </Link>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  )
}
