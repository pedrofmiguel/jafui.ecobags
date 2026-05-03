import { createServerClient } from '@supabase/ssr'
import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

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

export async function middleware(request: NextRequest) {
  // Skip entirely if env vars are missing (e.g. during local builds without .env)
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
    return NextResponse.next()
  }

  const { pathname } = request.nextUrl
  const response = NextResponse.next()

  // ── Admin auth guard ────────────────────────────────────────────────────
  if (pathname.startsWith('/admin') && !pathname.startsWith('/admin/login')) {
    const supabase = makeSupabase(request, response)
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      return NextResponse.redirect(new URL('/admin/login', request.url))
    }
    return response
  }

  // ── Site pause guard (public routes only) ──────────────────────────────
  const isPublic =
    !pathname.startsWith('/admin') &&
    !pathname.startsWith('/paused') &&
    !pathname.startsWith('/api')

  if (isPublic) {
    const supabase = makeSupabase(request, response)
    const { data: settings } = await supabase
      .from('site_settings')
      .select('is_paused')
      .eq('id', 1)
      .single()

    if (settings?.is_paused) {
      return NextResponse.redirect(new URL('/paused', request.url))
    }
  }

  return response
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon\\.ico).*)',
  ],
}
