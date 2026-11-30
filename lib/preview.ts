/**
 * Test mode: a way past the lock screen ("Em breve" or "Em pausa") for the
 * shop's own people, while everyone else still sees it.
 *
 * The password is the PREVIEW_PASSWORD environment variable, never the code:
 * the repository is public. Typed at /entrar, it leaves two cookies:
 * - PREVIEW_COOKIE, which the proxy checks. It holds a hash of the
 *   password, not the password, so changing PREVIEW_PASSWORD signs everyone
 *   out. Only the server can read it.
 * - PREVIEW_MARK, which only says test mode is on, for the badge and the
 *   pause watcher in the browser. It opens nothing by itself.
 *
 * With no PREVIEW_PASSWORD set, test mode is off and /entrar says so.
 */

export const PREVIEW_COOKIE = 'jf_preview'
export const PREVIEW_MARK = 'jf_preview_on'
/** Thirty days, then the password again. */
export const PREVIEW_MAX_AGE = 60 * 60 * 24 * 30

/** What PREVIEW_COOKIE holds for a password. Web Crypto, so it runs in the proxy too. */
export async function previewToken(password: string): Promise<string> {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`jafui-preview:${password}`))
  return Array.from(new Uint8Array(bytes), (b) => b.toString(16).padStart(2, '0')).join('')
}

/** Whether a PREVIEW_COOKIE value opens the lock. False when test mode is off. */
export async function hasPreview(value: string | undefined): Promise<boolean> {
  const password = process.env.PREVIEW_PASSWORD
  if (!password || !value) return false
  return value === (await previewToken(password))
}

/** Whether the browser is in test mode, read from PREVIEW_MARK. Client side only. */
export function previewMarked(): boolean {
  return typeof document !== 'undefined' && document.cookie.split('; ').includes(`${PREVIEW_MARK}=1`)
}
