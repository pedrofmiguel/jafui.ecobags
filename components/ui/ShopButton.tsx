import Link from 'next/link'

const TONES = {
  /** On the front page's sand: the ink fill, the sand words. */
  sand: 'bg-jf-ink text-jf-sand hover:bg-jf-ink-soft',
  /** On a white page. */
  paper: 'bg-ink text-paper hover:bg-ink-muted',
  /** On a band of colour (Como Funciona's green, Onde Estamos' rust): white, the words in ink. */
  band: 'bg-white text-jf-ink hover:bg-white/85',
} as const

/**
 * The way into the Loja, the same button wherever it is offered: the front
 * page's opening and statement, the foot of the front page, Como Funciona,
 * Onde Estamos, a sold piece and a page that does not exist. It used to be
 * four buttons ("VER A LOJA", "Ver Loja", "Ver a loja", "TODOS OS
 * PRODUTOS"), each set differently; now one shape, one setting, its fill
 * taken from the ground it sits on.
 *
 * Filled rather than outlined, the one solid shape on the page, so it reads
 * as the way in at a glance. The arrow leans forward on hover.
 */
export function ShopButton({
  children,
  className = '',
  tone = 'sand',
  ...props
}: Omit<React.ComponentProps<typeof Link>, 'href'> & { tone?: keyof typeof TONES }) {
  return (
    <Link
      href="/products"
      {...props}
      className={`group inline-flex items-center gap-3 px-8 py-4 text-[13px] sm:text-[14px] font-medium tracking-[0.14em] uppercase transition-[background-color,scale] duration-150 active:scale-[0.97] ${TONES[tone]} ${className}`}
    >
      {children}
      <span
        aria-hidden
        className="transition-transform duration-200 ease-[cubic-bezier(0.2,0,0,1)] group-hover:translate-x-1 motion-reduce:transition-none"
      >
        →
      </span>
    </Link>
  )
}
