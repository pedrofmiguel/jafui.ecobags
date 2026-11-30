import { createServerClient } from '@supabase/ssr'
import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { canOpen, roleFor } from '@/lib/staff'
import { hasPreview, PREVIEW_COOKIE, PREVIEW_MARK } from '@/lib/preview'

function makeSupabase(request: NextRequest, response: NextResponse) {
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (cookiesToSet) => {
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options)
          )
        },
      },
    }
  )
}

export async function proxy(request: NextRequest) {
  // Skip entirely if env vars are missing
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
    return NextResponse.next()
  }

  const { pathname } = request.nextUrl
  const response = NextResponse.next()

  // Never redirect static assets. Without this, files in /public (the logo,
  // favicons, the webmanifest) get sent to /coming-soon or /paused and the
  // browser receives HTML where it expected an image.
  if (/\.[a-zA-Z0-9]+$/.test(pathname)) {
    return response
  }

  // ── Admin auth guard ────────────────────────────────────────────────────
  // Signed in is not enough: the account needs a backoffice role, and the
  // role must open this page (lib/staff.ts). The database enforces the same.
  if (pathname.startsWith('/admin') && !pathname.startsWith('/admin/login')) {
    const supabase = makeSupabase(request, response)
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      return NextResponse.redirect(new URL('/admin/login', request.url))
    }
    const role = await roleFor(supabase)
    if (!role) {
      return NextResponse.redirect(new URL('/admin/login?acesso=sem', request.url))
    }
    if (!canOpen(role, pathname)) {
      return NextResponse.redirect(new URL('/admin', request.url))
    }
    return response
  }

  // ── Site mode guard (public routes only) ───────────────────────────────
  // /order-confirmed is where SumUp sends a customer after paying, and
  // arriving there is one of the ways a payment is found (lib/order-payments.ts).
  // It shows only a thank-you, so it stays open while the shop is closed:
  // otherwise a payment made then is only found by SumUp's notification.
  const isPublic =
    !pathname.startsWith('/admin') &&
    !pathname.startsWith('/paused') &&
    !pathname.startsWith('/coming-soon') &&
    !pathname.startsWith('/entrar') &&
    !pathname.startsWith('/order-confirmed') &&
    !pathname.startsWith('/api')

  if (isPublic) {
    const supabase = makeSupabase(request, response)
    const { data: settings } = await supabase
      .from('site_settings')
      .select('is_paused, site_mode')
      .eq('id', 1)
      .single()

    // Fall back to the legacy boolean if site_mode isn't populated yet.
    // A failed query leaves settings null, which keeps the site live rather
    // than locking everyone out.
    const mode = settings?.site_mode ?? (settings?.is_paused ? 'paused' : 'active')

    // Test mode (lib/preview.ts): whoever typed the password at /entrar
    // sees the shop as if it were open.
    if (mode !== 'active' && (await hasPreview(request.cookies.get(PREVIEW_COOKIE)?.value))) {
      return response
    }
    // Open to everyone: test mode has nothing left to open, so it ends,
    // and its badge with it. Only on a real answer, never a failed query.
    if (settings && mode === 'active' && request.cookies.has(PREVIEW_MARK)) {
      response.cookies.delete(PREVIEW_COOKIE)
      response.cookies.delete(PREVIEW_MARK)
    }

    if (mode === 'coming_soon') {
      return NextResponse.redirect(new URL('/coming-soon', request.url))
    }
    if (mode === 'paused') {
      return NextResponse.redirect(new URL('/paused', request.url))
    }
  }

  return response
}

export const config = {
  matcher: [
    // Skip Next internals and anything with a file extension (images, fonts,
    // favicons, site.webmanifest, robots.txt…) so assets are never redirected.
    '/((?!_next/static|_next/image|.*\\.[a-zA-Z0-9]+$).*)',
  ],
}
