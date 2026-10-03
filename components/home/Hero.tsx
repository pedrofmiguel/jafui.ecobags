import Image from 'next/image'
import Link from 'next/link'
import { ArrowUpRight } from 'lucide-react'

interface HeroProps {
  /** Small line at the top of the band. */
  eyebrow?: string
  /** The paragraph under it. */
  body?: string
  ctaLabel?: string
  ctaHref?: string
}

/**
 * The front page hero, built to frame 1.
 *
 * A server component with no state: this was a cross-fading slider, and the
 * panels it cycled had to be uploaded and stored. One photograph and one
 * colour say the same thing without a row in the database or a kilobyte of
 * client JavaScript.
 *
 * Proportions are measured off the frame rather than estimated: the
 * photograph takes 32.6% of the width, the band is #838F5B, and the whole
 * thing sits at 2.26:1. The ratio is applied only from lg, because at phone
 * widths a 2.26:1 band would be a stripe.
 */
export function Hero({ eyebrow, body, ctaLabel, ctaHref }: HeroProps) {
  return (
    <section className="grid grid-cols-1 lg:grid-cols-[32.6%_1fr] min-h-[58dvh] lg:min-h-0 lg:aspect-[2.26/1]">
      <div className="relative min-h-[32dvh] lg:min-h-0 bg-[#D9D9D9]">
        <Image
          src="/hero/melao.jpg"
          alt=""
          fill
          priority
          sizes="(max-width: 1024px) 100vw, 33vw"
          className="object-cover"
        />
      </div>

      <div className="relative bg-[#838F5B] flex flex-col justify-between p-6 sm:p-10 lg:pt-24">
        {/* Set wide, small and uppercase, which is how the frames label
            everything. The measure is held short so it breaks into the four
            or five lines the design shows rather than running the full band. */}
        <div className="max-w-[46ch]">
          {eyebrow && (
            <p className="text-[11px] leading-[1.7] tracking-[0.14em] uppercase text-white">
              {eyebrow}
            </p>
          )}
          {body && (
            <p className="mt-3 text-[11px] leading-[1.7] tracking-[0.14em] uppercase text-white">
              {body}
            </p>
          )}
        </div>

        <div className="flex items-end justify-between gap-6">
          {ctaLabel && ctaHref ? (
            <Link
              href={ctaHref}
              className="group inline-flex items-center gap-1.5 text-[11px] tracking-[0.14em] uppercase text-white transition-[opacity,scale] duration-150 hover:opacity-80 active:scale-[0.96]"
            >
              {ctaLabel}
              <ArrowUpRight
                size={14}
                strokeWidth={1.5}
                aria-hidden
                className="transition-transform duration-200 ease-out group-hover:-translate-y-0.5 group-hover:translate-x-0.5 motion-reduce:transition-none"
              />
            </Link>
          ) : (
            <span />
          )}

          <Image
            src="/brand/jafui-mark-white.png"
            alt=""
            aria-hidden
            width={609}
            height={604}
            className="hidden sm:block w-[86px] h-auto select-none"
          />
        </div>
      </div>
    </section>
  )
}
