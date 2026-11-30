import Link from 'next/link'
import Image from 'next/image'
import { ProductCard } from './ProductCard'
import { CollectionDescription } from './CollectionDescription'
import { collectionDescription } from '@/lib/products'
import type { Locale } from '@/lib/i18n/dictionaries'
import type { Collection, Product } from '@/types'

interface CollectionRowProps {
  collection: Collection
  /** The site's language, for her description. */
  locale: Locale
  /** How many pieces to show beside the cover. */
  preview: number
  /** "Ver toda a coleção", already resolved for the locale. */
  seeLabel: string
  /** Larger on the catalogue, smaller on the front page. */
  headingClassName?: string
  /** The ground it sits on: the white site, or the front page's sand. See ProductCard. */
  surface?: 'paper' | 'sand'
}

const SURFACE = {
  paper: { heading: 'text-ink', text: 'text-ink-muted', link: 'text-ink', cover: 'bg-[#D9D9D9]' },
  sand: { heading: 'text-jf-ink', text: 'text-jf-ink-soft', link: 'text-jf-ink', cover: 'bg-jf-linen' },
}

/**
 * One coleção as a row: its name, her description, then a band whose first
 * cell is the cover and whose remaining cells are a few of its pieces.
 *
 * Shared by the Loja and the front page so the two cannot drift. They differ
 * only in how many pieces sit beside the cover, which is what `preview` is.
 * Tailwind needs the column count as a literal class, so the two shapes are
 * named here rather than interpolated.
 */
const COLUMNS: Record<number, string> = {
  3: 'grid-cols-2 lg:grid-cols-4',
  4: 'grid-cols-2 lg:grid-cols-5',
}

export function CollectionRow({
  collection,
  locale,
  preview,
  seeLabel,
  headingClassName = 'text-[clamp(1.9rem,3.4vw,2.75rem)]',
  surface = 'paper',
}: CollectionRowProps) {
  const pieces = (collection.products ?? []).slice(0, preview)
  const s = SURFACE[surface]
  const description = collectionDescription(collection, locale)

  return (
    <section>
      <h2 className={`${headingClassName} leading-[1.05] tracking-[-0.03em] ${s.heading}`}>
        {collection.name}
      </h2>

      {description && (
        // Read as body text, not a caption: at 14px in a 34ch column her
        // descriptions were small and ran long. Wider as it grows, so a long
        // one does not get much taller. A step larger again on a computer.
        // A long one is cut to its first lines, with "Ver mais".
        // The size is set here, so the measure (in ch) is of the text's type.
        <div className="mt-6 max-w-[62ch] text-[16px] sm:text-[18px] lg:text-[20px] leading-[1.55]">
          <CollectionDescription text={description} className={s.text} buttonClassName={s.link} />
        </div>
      )}

      <div className={`mt-12 grid ${COLUMNS[preview] ?? COLUMNS[4]} gap-x-5 gap-y-10 items-start`}>
        {/* The link floats above the cover instead of sitting in the flow.
            In the flow it pushed the cover down by its own height, so the
            coleção's picture started lower than the pieces beside it and the
            row never lined up. */}
        <div className="relative">
          {/* Underlined and with an arrow at rest, not only on hover: in
              small grey type with nothing to mark it, it read as a caption. */}
          <Link
            href={`/collections/${collection.slug}`}
            className={`group absolute -top-8 left-0 inline-flex items-center gap-1.5 text-[13px] ${s.link}`}
          >
            <span className="underline decoration-1 underline-offset-[5px]">{seeLabel}</span>
            <span
              aria-hidden
              className="transition-transform duration-200 ease-[cubic-bezier(0.2,0,0,1)] group-hover:translate-x-1 motion-reduce:transition-none"
            >
              →
            </span>
          </Link>

          {/* Same ratio as a ProductCard's photograph, so the cover and the
              pieces share a top and a bottom edge. */}
          <Link
            href={`/collections/${collection.slug}`}
            className={`relative block aspect-[4/3] overflow-hidden group ${s.cover}`}
            aria-label={collection.name}
          >
            {collection.image && (
              <Image
                src={collection.image}
                alt=""
                fill
                sizes="(max-width: 1024px) 50vw, 20vw"
                className="object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03] motion-reduce:transition-none"
              />
            )}
          </Link>
        </div>

        {pieces.map((p: Product) => (
          <ProductCard key={p.id} product={p} surface={surface} />
        ))}
      </div>
    </section>
  )
}
