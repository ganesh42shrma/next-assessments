import NextAuth from 'next-auth'
import type { NextAuthConfig } from 'next-auth'
import CredentialsProvider from 'next-auth/providers/credentials'
import { NextRequest } from 'next/server'
import connectDB from '@/lib/db'
import User from '@/models/User'
import '@/models/Organization'
import { loginSchema } from '@/utils/validators'

export const authOptions: NextAuthConfig = {
  providers: [
    CredentialsProvider({
      name: 'credentials',
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' }
      },
      async authorize(credentials) {
        try {
          console.log('[NextAuth] Authorize attempt for:', credentials?.email)
          
          if (!credentials?.email || !credentials?.password) {
            console.log('[NextAuth] Missing credentials')
            return null
          }

          const parseResult = loginSchema.safeParse(credentials)
          if (!parseResult.success) {
            console.log('[NextAuth] Validation failed:', parseResult.error)
            return null
          }
          const { email, password } = parseResult.data

          console.log('[NextAuth] Attempting DB connection...')
          await connectDB()
          console.log('[NextAuth] DB connected successfully')

          console.log('[NextAuth] Looking up user:', email)
          const user = await User.findOne({ email })
          if (!user) {
            console.log('[NextAuth] User not found')
            return null
          }

          console.log('[NextAuth] User found:', user.email, 'role:', user.role)

          // Check if user has password set (for invited users who haven't registered yet)
          if (!user.password) {
            console.log('[NextAuth] User has no password set')
            return null // Account not set up
          }

          // Check if email is verified (required for candidates only)
          if (!user.emailVerified && user.role === 'user') {
            console.log('[NextAuth] Email not verified for user role')
            return null // Email not verified for candidate users
          }

          console.log('[NextAuth] Comparing password...')
          const isPasswordValid = await user.comparePassword(password)
          if (!isPasswordValid) {
            console.log('[NextAuth] Password invalid')
            return null
          }

          console.log('[NextAuth] Login successful for:', user.email)
          
          // Populate organization to include in token (not needed for superadmin)
          if (user.role !== 'superadmin' && user.organization) {
            await user.populate('organization', '_id name slug')
          }
          
          return {
            id: user._id.toString(),
            name: user.name,
            email: user.email,
            role: user.role,
            organizationId: user.role === 'superadmin' ? null : (user.organization?._id?.toString() || null),
          }
        } catch (e) {
          console.error('[NextAuth] Authorize error:', e)
          return null
        }
      }
    })
  ],
  session: {
    strategy: 'jwt',
    maxAge: 30 * 24 * 60 * 60, // 30 days
  },
  cookies: {
    sessionToken: {
      name: `${process.env.NODE_ENV === 'production' ? '__Secure-' : ''}next-auth.session-token`,
      options: {
        httpOnly: true,
        sameSite: 'lax',
        path: '/',
        secure: process.env.NODE_ENV === 'production', // Only send over HTTPS in production
        // Don't set domain - let browser handle it for subdomain compatibility
        // domain: process.env.NODE_ENV === 'production' ? '.machinehack.com' : undefined,
      },
    },
    callbackUrl: {
      name: `${process.env.NODE_ENV === 'production' ? '__Secure-' : ''}next-auth.callback-url`,
      options: {
        httpOnly: true,
        sameSite: 'lax',
        path: '/',
        secure: process.env.NODE_ENV === 'production',
        // Don't set domain - let browser handle it for subdomain compatibility
        // domain: process.env.NODE_ENV === 'production' ? '.machinehack.com' : undefined,
      },
    },
    csrfToken: {
      name: `${process.env.NODE_ENV === 'production' ? '__Host-' : ''}next-auth.csrf-token`,
      options: {
        httpOnly: true,
        sameSite: 'lax',
        path: '/',
        secure: process.env.NODE_ENV === 'production',
      },
    },
  },
  callbacks: {
    async jwt({ token, user, trigger, session }) {
      // On initial sign in, persist role, name, and organization on the token
      if (user) {
        token.role = (user as any).role
        if ((user as any).name) token.name = (user as any).name
        if ((user as any).organizationId) token.organizationId = (user as any).organizationId
      }
      // When client calls session.update({ name }), update token name
      if (trigger === 'update' && session?.name) {
        token.name = session.name as string
      }
      return token
    },
    async session({ session, token }) {
      if (token && session.user) {
        session.user.id = token.sub as string
        session.user.role = token.role as string
        if (token.name) session.user.name = token.name as string
        if (token.organizationId) session.user.organizationId = token.organizationId as string
      }
      return session
    },
  },
  pages: {
    signIn: '/login',
    error: '/login',
  },
  secret: process.env.NEXTAUTH_SECRET,
}

const { handlers, auth } = NextAuth(authOptions)

// Wrap handlers to add logging
const originalGET = handlers.GET
const originalPOST = handlers.POST

export const GET = async (req: NextRequest) => {
  console.log("Request host:", req.headers.get('host'))
  console.log("NEXTAUTH_URL:", process.env.NEXTAUTH_URL)
  console.log("NEXTAUTH_TRUST_HOST:", process.env.NEXTAUTH_TRUST_HOST)
  const response = await originalGET(req)
  // Log cookie headers for debugging
  const setCookieHeaders = response.headers.getSetCookie()
  if (setCookieHeaders.length > 0) {
    console.log(`[NextAuth] Setting ${setCookieHeaders.length} cookie(s)`)
    setCookieHeaders.forEach((cookie, idx) => {
      console.log(`[NextAuth] Cookie ${idx + 1}: ${cookie.substring(0, 100)}...`)
    })
  }
  return response
}

export const POST = async (req: NextRequest) => {
  console.log("Request host:", req.headers.get('host'))
  console.log("NEXTAUTH_URL:", process.env.NEXTAUTH_URL)
  console.log("NEXTAUTH_TRUST_HOST:", process.env.NEXTAUTH_TRUST_HOST)
  // Log incoming cookies
  const cookieHeader = req.headers.get('cookie')
  if (cookieHeader) {
    console.log(`[NextAuth] Incoming cookies: ${cookieHeader.substring(0, 200)}...`)
  } else {
    console.log(`[NextAuth] No cookies in request`)
  }
  const response = await originalPOST(req)
  // Log cookie headers for debugging
  const setCookieHeaders = response.headers.getSetCookie()
  if (setCookieHeaders.length > 0) {
    console.log(`[NextAuth] Setting ${setCookieHeaders.length} cookie(s)`)
    setCookieHeaders.forEach((cookie, idx) => {
      console.log(`[NextAuth] Cookie ${idx + 1}: ${cookie.substring(0, 100)}...`)
    })
  }
  return response
}

export { auth }
