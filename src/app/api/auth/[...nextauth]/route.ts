import NextAuth from 'next-auth'
import type { NextAuthConfig } from 'next-auth'
import CredentialsProvider from 'next-auth/providers/credentials'
import { NextRequest } from 'next/server'
import connectDB from '@/lib/db'
import User from '@/models/User'
import '@/models/Organization'
import { loginSchema } from '@/utils/validators'
import logger from '@/lib/logger'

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
          logger.debug('NextAuth authorize attempt', { email: credentials?.email })
          
          if (!credentials?.email || !credentials?.password) {
            logger.warn('NextAuth missing credentials')
            return null
          }

          const parseResult = loginSchema.safeParse(credentials)
          if (!parseResult.success) {
            logger.warn('NextAuth validation failed', { error: parseResult.error })
            return null
          }
          const { email, password } = parseResult.data

          await connectDB()

          const user = await User.findOne({ email })
          if (!user) {
            logger.warn('NextAuth user not found', { email })
            return null
          }

          // Check if user has password set (for invited users who haven't registered yet)
          if (!user.password) {
            logger.warn('NextAuth user has no password set', { email })
            return null // Account not set up
          }

          // Check if email is verified (required for candidates only)
          if (!user.emailVerified && user.role === 'user') {
            logger.warn('NextAuth email not verified for candidate', { email })
            return null // Email not verified for candidate users
          }

          const isPasswordValid = await user.comparePassword(password)
          if (!isPasswordValid) {
            logger.warn('NextAuth invalid password', { email })
            return null
          }

          logger.info('NextAuth login successful', { 
            email: user.email,
            userId: user._id,
            role: user.role,
          })
          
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
          logger.error('NextAuth authorize error', { error: e })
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
  logger.debug('NextAuth GET request', {
    host: req.headers.get('host'),
    nextAuthUrl: process.env.NEXTAUTH_URL,
    trustHost: process.env.NEXTAUTH_TRUST_HOST,
  })
  
  const response = await originalGET(req)
  
  // Log cookie headers for debugging
  const setCookieHeaders = response.headers.getSetCookie()
  if (setCookieHeaders.length > 0) {
    logger.debug(`NextAuth setting ${setCookieHeaders.length} cookie(s)`)
  }
  
  return response
}

export const POST = async (req: NextRequest) => {
  logger.debug('NextAuth POST request', {
    host: req.headers.get('host'),
    nextAuthUrl: process.env.NEXTAUTH_URL,
    trustHost: process.env.NEXTAUTH_TRUST_HOST,
    hasCookies: !!req.headers.get('cookie'),
  })
  
  const response = await originalPOST(req)
  
  // Log cookie headers for debugging
  const setCookieHeaders = response.headers.getSetCookie()
  if (setCookieHeaders.length > 0) {
    logger.debug(`NextAuth setting ${setCookieHeaders.length} cookie(s)`)
  }
  
  return response
}

export { auth }
