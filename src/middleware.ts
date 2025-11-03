import { NextResponse, NextRequest } from 'next/server'
import { getToken } from 'next-auth/jwt'
import { ROLES } from '@/utils/constants'

export async function middleware(req: NextRequest) {
  const pathname = req.nextUrl.pathname

  // Public routes that don't require authentication
  const publicRoutes = ['/', '/login', '/reset-password', '/invite']
  if (publicRoutes.includes(pathname) || pathname.startsWith('/reset-password/confirm')) {
    return NextResponse.next()
  }

  const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET })

  // Require auth for anything matched by config.matcher
  if (!token) {
    return NextResponse.redirect(new URL('/login', req.url))
  }

  // Role checks
  if (pathname.startsWith('/admin')) {
    if (token.role !== ROLES.ADMIN) {
      return NextResponse.redirect(new URL('/unauthorized', req.url))
    }
  }

  if (pathname.startsWith('/hr')) {
    if (token.role !== ROLES.HR && token.role !== ROLES.ADMIN) {
      return NextResponse.redirect(new URL('/unauthorized', req.url))
    }
  }

  if (pathname.startsWith('/user') || pathname.startsWith('/assessments') || pathname.startsWith('/results')) {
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
    '/admin/:path*',
    '/hr/:path*',
    '/user/:path*',
    '/assessments/:path*',
    '/results/:path*',
    '/api/protected/:path*',
  ],
}
