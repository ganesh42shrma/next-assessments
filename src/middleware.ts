import { NextResponse, NextRequest } from 'next/server'
import { getServerAuthToken } from '@/lib/authToken'
import { ROLES } from '@/utils/constants'

export async function middleware(req: NextRequest) {
  const pathname = req.nextUrl.pathname
  const cookieHeader = req.headers.get('cookie')
  
  const token = await getServerAuthToken(req)

  // Redirect authenticated users away from login page and landing page
  if ((pathname === '/login' || pathname === '/') && token) {
    const role = token.role as string
    if (role === ROLES.SUPERADMIN) {
      return NextResponse.redirect(new URL('/superadmin/dashboard', req.url))
    } else if (role === ROLES.ADMIN) {
      return NextResponse.redirect(new URL('/admin/dashboard', req.url))
    } else if (role === ROLES.HR) {
      return NextResponse.redirect(new URL('/hr/dashboard', req.url))
    } else {
      return NextResponse.redirect(new URL('/user/dashboard', req.url))
    }
  }

  // Public routes that don't require authentication
  const publicRoutes = ['/', '/login', '/reset-password', '/invite', '/unauthorized']
  if (publicRoutes.includes(pathname) || pathname.startsWith('/reset-password/confirm')) {
    return NextResponse.next()
  }

  // Require auth for anything matched by config.matcher
  if (!token) {
    return NextResponse.redirect(new URL('/login', req.url))
  }

  // Superadmin bypasses role checks
  if ((token.role as string) === ROLES.SUPERADMIN) {
    return NextResponse.next()
  }

  // Role checks
  if (pathname.startsWith('/superadmin')) {
    if (token.role !== ROLES.SUPERADMIN) {
      return NextResponse.redirect(new URL('/unauthorized', req.url))
    }
  }

  if (pathname.startsWith('/admin')) {
    if (token.role !== ROLES.ADMIN && token.role !== ROLES.SUPERADMIN) {
      return NextResponse.redirect(new URL('/unauthorized', req.url))
    }
  }

  if (pathname.startsWith('/hr')) {
    if (token.role !== ROLES.HR && token.role !== ROLES.ADMIN) {
      return NextResponse.redirect(new URL('/unauthorized', req.url))
    }
  }

  if (pathname.startsWith('/user') || pathname.startsWith('/assessments') || pathname.startsWith('/results')) {
    // Superadmin should be redirected to their own dashboard
    if (token && (token.role as string) === ROLES.SUPERADMIN) {
      return NextResponse.redirect(new URL('/superadmin/dashboard', req.url))
    }
    // any authenticated user is allowed here; specific role checks can be added if needed
    if (!token) {
      return NextResponse.redirect(new URL('/login', req.url))
    }
    return NextResponse.next()
  }

  return NextResponse.next()
}

export const config = {
  matcher: [
    '/',
    '/login',
    '/superadmin/:path*',
    '/admin/:path*',
    '/hr/:path*',
    '/user/:path*',
    '/assessments/:path*',
    '/results/:path*',
    '/api/protected/:path*',
  ],
}
