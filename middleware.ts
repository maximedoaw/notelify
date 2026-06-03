import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

const ROLE_ROUTES: Record<string, string[]> = {
  '/dsi':     ['dsi'],
  '/daac':    ['daac', 'dsi'],
  '/teacher': ['teacher', 'dsi'],
  '/student': ['student'],
}

export function middleware(request: NextRequest) {
  const role = request.cookies.get('eval-role')?.value
  const path = request.nextUrl.pathname

  if (path === '/') return NextResponse.next()

  for (const [route, allowedRoles] of Object.entries(ROLE_ROUTES)) {
    if (path.startsWith(route)) {
      if (!role || !allowedRoles.includes(role)) {
        return NextResponse.redirect(new URL('/', request.url))
      }
    }
  }

  return NextResponse.next()
}

export const config = {
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico).*)'],
}
