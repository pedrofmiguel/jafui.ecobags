import Link from 'next/link'

/**
 * "Ver a loja" on the front page, as a button rather than an underlined
 * word: filled in the ink, the one solid shape on the sand, so it reads as
 * the way in at a glance. The arrow leans forward on hover. Shared by the
 * hero and the statement so the two stay the same.
 */
export function ShopButton({
  children,
  className = '',
  ...props
}: Omit<React.ComponentProps<typeof Link>, 'href'>) {
  return (
    <Link
      href="/products"
      {...props}
      className={`group inline-flex items-center gap-3 bg-jf-ink px-8 py-4 text-[13px] sm:text-[14px] font-medium tracking-[0.14em] uppercase text-jf-sand transition-[background-color,scale] duration-150 hover:bg-jf-ink-soft active:scale-[0.97] ${className}`}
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
