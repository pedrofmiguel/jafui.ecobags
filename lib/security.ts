/**
 * Shared request guards for public API routes.
 *
 * Layered deliberately: each check is cheap enough to run before the next,
 * and none is sufficient on its own.
 */

/**
 * Rejects posts whose Origin doesn't match the host the request arrived on.
 *
 * Compared against the actual host rather than a hardcoded allowlist, so it
 * holds on the apex domain, on www, on every deploy preview and on localhost
 * with nothing to keep in sync.
 */
export function isAllowedOrigin(request: Request): boolean {
  const origin = request.headers.get('origin')

  // A missing Origin is allowed through on purpose: some privacy tooling
  // strips the header, and rejecting those turns a spam control into a form
  // that is quietly broken for real people. Turnstile covers that case.
  if (!origin) return true

  const host = request.headers.get('x-forwarded-host') ?? request.headers.get('host')
  if (!host) return true

  try {
    return new URL(origin).host === host
  } catch {
    // An Origin that isn't a URL was not sent by a browser.
    return false
  }
}

/**
 * Client address for rate limiting.
 *
 * Keyed off x-real-ip rather than the leftmost x-forwarded-for entry: the
 * forwarded chain is client-writable at its left end, so one caller could
 * otherwise look like thousands by rotating the header. The fallback takes
 * the LAST entry, which is the one the edge appended.
 */
export function clientIp(request: Request): string {
  const real = request.headers.get('x-real-ip')?.trim()
  if (real) return real
  return request.headers.get('x-forwarded-for')?.split(',').pop()?.trim() || 'unknown'
}

export interface RateLimitOptions {
  windowMs: number
  max: number
  maxKeys?: number
}

/**
 * Fixed-window limiter backed by an in-process Map.
 *
 * This lives per serverless instance, so it only slows one warm function —
 * it's a speed bump, not a wall. Turnstile is the wall.
 *
 * Each caller gets its own Map so endpoints can hold different limits.
 */
export function createRateLimiter({ windowMs, max, maxKeys = 5_000 }: RateLimitOptions) {
  const hits = new Map<string, number[]>()

  function evictExpired(now: number): void {
    for (const [key, times] of hits) {
      if (times[times.length - 1] < now - windowMs) hits.delete(key)
    }
  }

  return function isThrottled(key: string): boolean {
    const now = Date.now()
    const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs)

    // Stop the array growing without bound under sustained flooding.
    if (recent.length <= max + 1) recent.push(now)
    hits.set(key, recent)

    // Evict only what has expired. Clearing the whole map past a size
    // threshold would hand an attacker a reset button: flood it with
    // distinct keys and every window, theirs included, goes back to zero.
    if (hits.size > maxKeys) evictExpired(now)

    return recent.length > max
  }
}

/**
 * Verifies a Cloudflare Turnstile token.
 *
 * `failOpen` decides what happens when the check cannot run at all — the
 * secret is missing, or Cloudflare is unreachable.
 *
 *   failOpen: true  → allow. Correct for a CONTACT form: a lost enquiry
 *                     costs the client real money, a spam message costs a click.
 *   failOpen: false → refuse. Required for anything touching orders,
 *                     coupons or payment.
 */
export async function verifyTurnstile(
  token: string | undefined,
  ip: string,
  { failOpen }: { failOpen: boolean }
): Promise<boolean> {
  const secret = process.env.TURNSTILE_SECRET_KEY

  if (!secret) {
    console.error('[security] TURNSTILE_SECRET_KEY missing')
    return failOpen
  }

  if (!token) return false

  try {
    const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ secret, response: token, remoteip: ip }),
    })
    const data = (await res.json()) as { success?: boolean }
    return data.success === true
  } catch (error) {
    console.error('[security] turnstile unreachable', error)
    return failOpen
  }
}
