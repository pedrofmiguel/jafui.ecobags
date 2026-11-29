import { Fragment, type ReactNode } from 'react'
import { interpolate } from '@/lib/i18n/dictionaries'

export interface LegalSection {
  /** Its anchor: /privacidade#cookies. */
  id: string
  title: string
  body: string
}

interface LegalPageProps {
  title: string
  updated: string
  intro: string
  sections: LegalSection[]
  /** What {empresa}, {nif}, {morada}, {email} and {horas} stand for. */
  vars: Record<string, string | number>
}

/**
 * The Privacidade and Termos pages: a title, the date they were last
 * changed, and numbered sections, set like Como Funciona's closing note
 * (the heading in its own column, the text beside it) so a long page of
 * small print still reads as part of the site.
 *
 * Every text comes from Textos, so it is written as plain text: a blank
 * line starts a paragraph, a block of lines starting "- " is a list, one of
 * lines starting "1. " a numbered list, and addresses (www.cnpd.pt, an
 * email) become links.
 */
export function LegalPage({ title, updated, intro, sections, vars }: LegalPageProps) {
  return (
    <div className="max-w-[1100px] mx-auto px-6 sm:px-8 pt-32 pb-28">
      <header className="rise max-w-[58ch] mb-16 sm:mb-20">
        <h1 className="text-[30px] sm:text-[40px] leading-[1.1] tracking-[-0.02em] text-ink mb-4">{title}</h1>
        <p className="text-[12px] text-ink-faint mb-6">{updated}</p>
        <p className="text-[15px] text-ink-muted leading-[1.6] whitespace-pre-line">{interpolate(intro, vars)}</p>
      </header>

      <div className="rise" style={{ animationDelay: '100ms' }}>
        {sections.map((section, i) => (
          <section
            key={section.id}
            id={section.id}
            className="scroll-mt-28 grid grid-cols-12 gap-x-6 gap-y-3 py-8 sm:py-10 border-t border-border"
          >
            <h2 className="col-span-12 sm:col-span-3 text-[15px] text-ink tracking-[-0.01em] leading-snug">
              <span className="text-ink-faint tabular-nums mr-2">{String(i + 1).padStart(2, '0')}.</span>
              {section.title}
            </h2>
            <div className="col-span-12 sm:col-span-8 sm:col-start-5 max-w-[62ch] space-y-4 text-[14px] text-ink-muted leading-[1.65]">
              <TextBody text={interpolate(section.body, vars)} />
            </div>
          </section>
        ))}
      </div>
    </div>
  )
}

/**
 * A text written in Textos as plain text: a blank line starts a paragraph, a
 * block of lines starting "- " is a list, one of lines starting "1. " a
 * numbered list, and addresses become links. Also sets the washing
 * instructions page.
 */
export function TextBody({ text }: { text: string }) {
  return text
    .split(/\n\s*\n/)
    .map((block) => block.split('\n').map((line) => line.trim()).filter(Boolean))
    .filter((lines) => lines.length > 0)
    .map((lines, i) => {
      if (lines.every((line) => line.startsWith('- '))) {
        return (
          <ul key={i} className="list-disc pl-5 space-y-1.5 marker:text-ink-faint">
            {lines.map((line, j) => (
              <li key={j}>{linkify(line.slice(2))}</li>
            ))}
          </ul>
        )
      }
      if (lines.every((line) => /^\d+\.\s/.test(line))) {
        return (
          <ol key={i} className="list-decimal pl-5 space-y-1.5 marker:text-ink-faint marker:tabular-nums">
            {lines.map((line, j) => (
              <li key={j}>{linkify(line.replace(/^\d+\.\s+/, ''))}</li>
            ))}
          </ol>
        )
      }
      return (
        <p key={i}>
          {lines.map((line, j) => (
            <Fragment key={j}>
              {j > 0 && <br />}
              {linkify(line)}
            </Fragment>
          ))}
        </p>
      )
    })
}

/** Web and email addresses, without the full stop or comma that may follow them. */
const ADDRESS = /((?:https?:\/\/|www\.)[^\s]*[^\s.,;:)]|[\w.+-]+@[\w-]+(?:\.[\w-]+)+)/g

function linkify(text: string): ReactNode[] {
  return text.split(ADDRESS).map((part, i) => {
    if (i % 2 === 0) return part
    const href = part.includes('@') && !part.startsWith('http') && !part.startsWith('www.')
      ? `mailto:${part}`
      : part.startsWith('http')
        ? part
        : `https://${part}`
    const external = !href.startsWith('mailto:')
    return (
      <a
        key={i}
        href={href}
        target={external ? '_blank' : undefined}
        rel={external ? 'noopener noreferrer' : undefined}
        className="text-ink underline underline-offset-2 decoration-ink-faint hover:decoration-ink transition-colors"
      >
        {part}
      </a>
    )
  })
}
