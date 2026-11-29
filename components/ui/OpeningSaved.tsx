/**
 * What the cart, the checkout and the favourites show until the browser has
 * read what is saved in it. The server cannot see the visitor's saved cart,
 * so it used to send "O teu cesto está vazio", and on a phone that stood for
 * the seconds the page's script took to load, over a cart with a piece in
 * it (client, 27 Nov 2026: "o ícone do cesto mostrava 1 artigo, mas o cesto
 * abriu vazio"). Now the page says it is opening instead.
 *
 * Only ever seen on a page loaded or reloaded directly: moving between pages
 * inside the site, what is saved is already known.
 */
export function OpeningSaved({ title, message }: { title: string; message: string }) {
  return (
    <div className="max-w-[1100px] mx-auto px-6 sm:px-8 pt-32 pb-28">
      <div className="max-w-[46ch]">
        <h1 className="text-[30px] sm:text-[40px] leading-[1.1] tracking-[-0.02em] text-ink mb-5">{title}</h1>
        <p role="status" className="text-[14px] text-ink-muted leading-[1.6]">
          {message}
        </p>
      </div>
    </div>
  )
}
