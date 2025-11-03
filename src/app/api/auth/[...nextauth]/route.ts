import NextAuth from 'next-auth'
import type { NextAuthConfig } from 'next-auth'
import CredentialsProvider from 'next-auth/providers/credentials'
import connectDB from '@/lib/db'
import User from '@/models/User'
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
          if (!credentials?.email || !credentials?.password) {
            return null
          }

          const parseResult = loginSchema.safeParse(credentials)
          if (!parseResult.success) {
            return null
          }
          const { email, password } = parseResult.data

          await connectDB()

          const user = await User.findOne({ email })
          if (!user) {
            return null
          }

          // Check if user has password set (for invited users who haven't registered yet)
          if (!user.password) {
            return null // Account not set up
          }

          // Check if email is verified (required for candidates only)
          if (!user.emailVerified && user.role === 'user') {
            return null // Email not verified for candidate users
          }

          const isPasswordValid = await user.comparePassword(password)
          if (!isPasswordValid) {
            return null
          }

          return {
            id: user._id.toString(),
            name: user.name,
            email: user.email,
            role: user.role,
          }
        } catch (e) {
          console.error('Authorize error:', e)
          return null
        }
      }
    })
  ],
  session: {
    strategy: 'jwt',
  },
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.role = user.role
      }
      return token
    },
    async session({ session, token }) {
      if (token && session.user) {
        session.user.id = token.sub as string
        session.user.role = token.role as string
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
export const { GET, POST } = handlers
export { auth }
