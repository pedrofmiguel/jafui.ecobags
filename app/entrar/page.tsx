import type { Metadata } from 'next'
import Link from 'next/link'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { hasPreview, PREVIEW_COOKIE, PREVIEW_MARK, PREVIEW_MAX_AGE, previewToken } from '@/lib/preview'

/**
 * Test mode's door (lib/preview.ts): the password, and the way out. Linked
 * from nowhere; the proxy lets it through the lock screen. In Portuguese
 * only, since it is for the shop's own people.
 */

export const metadata: Metadata = { title: 'Entrar | Já Fui', robots: { index: false, follow: false } }

async function enter(formData: FormData) {
  'use server'
  const password = process.env.PREVIEW_PASSWORD
  const tried = String(formData.get('password') ?? '').trim()
  if (!password || tried !== password) {
    // A moment's wait makes guessing slow.
    await new Promise((r) => setTimeout(r, 800))
    redirect('/entrar?erro=1')
  }
  const store = await cookies()
  const options = { path: '/', maxAge: PREVIEW_MAX_AGE, sameSite: 'lax' as const, secure: process.env.NODE_ENV === 'production' }
  store.set(PREVIEW_COOKIE, await previewToken(password), { ...options, httpOnly: true })
  store.set(PREVIEW_MARK, '1', options)
  redirect('/')
}

async function leave() {
  'use server'
  const store = await cookies()
  store.delete(PREVIEW_COOKIE)
  store.delete(PREVIEW_MARK)
  redirect('/')
}

const BUTTON =
  'h-12 px-6 bg-[#F0E8D8] text-[#0D0D0D] text-[12px] tracking-[0.2em] uppercase transition-[background-color,scale] duration-150 hover:bg-[#D4C4A8] active:scale-[0.98]'
const QUIET = 'text-[12px] tracking-[0.2em] uppercase text-[#D4C4A8]/70 underline underline-offset-4 hover:text-[#F0E8D8]'

export default async function EnterPage({ searchParams }: { searchParams: Promise<{ erro?: string }> }) {
  const [{ erro }, store] = await Promise.all([searchParams, cookies()])
  const on = process.env.PREVIEW_PASSWORD ? await hasPreview(store.get(PREVIEW_COOKIE)?.value) : false

  return (
    <div className="min-h-screen bg-[#000000] flex flex-col items-center justify-center px-6 text-center text-[#F0E8D8]">
      <h1 className="text-2xl md:text-3xl font-light tracking-[0.35em] uppercase">Modo de teste</h1>

      {!process.env.PREVIEW_PASSWORD ? (
        <p className="mt-6 max-w-sm text-sm leading-relaxed text-[#D4C4A8]/70">
          O modo de teste não está ligado neste site.
        </p>
      ) : on ? (
        <>
          <p className="mt-6 max-w-sm text-sm leading-relaxed text-[#D4C4A8]/70">
            Estás a ver a loja como se estivesse aberta. Os clientes continuam a ver a página de espera.
          </p>
          <div className="mt-10 flex flex-col items-center gap-6">
            <Link href="/" className={`${BUTTON} inline-flex items-center`}>
              Ir para a loja
            </Link>
            <form action={leave}>
              <button type="submit" className={QUIET}>
                Sair do modo de teste
              </button>
            </form>
          </div>
        </>
      ) : (
        <>
          <p className="mt-6 max-w-sm text-sm leading-relaxed text-[#D4C4A8]/70">
            Para ver a loja enquanto está fechada ao público.
          </p>
          <form action={enter} className="mt-10 w-full max-w-xs flex flex-col gap-3">
            <label htmlFor="password" className="sr-only">
              Palavra-passe
            </label>
            <input
              id="password"
              name="password"
              type="password"
              required
              autoFocus
              autoComplete="current-password"
              placeholder="Palavra-passe"
              aria-invalid={erro ? true : undefined}
              aria-describedby={erro ? 'erro' : undefined}
              className="h-12 px-4 bg-transparent border border-[#D4C4A8]/40 text-[16px] text-[#F0E8D8] placeholder:text-[#D4C4A8]/40 outline-none focus:border-[#F0E8D8]"
            />
            {erro && (
              <p id="erro" role="alert" className="text-[13px] text-[#E8A27C]">
                A palavra-passe não está certa.
              </p>
            )}
            <button type="submit" className={BUTTON}>
              Entrar
            </button>
          </form>
        </>
      )}
    </div>
  )
}
