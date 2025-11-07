'use client'

import { useState, useEffect } from 'react'
import Image from 'next/image'
import { signIn, getSession } from 'next-auth/react'
import { useRouter, useSearchParams } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Eye, EyeOff, Loader2 } from 'lucide-react'
import Link from 'next/link'

export function LoginCard() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const router = useRouter()
  const searchParams = useSearchParams()

  const [nextUrl, setNextUrl] = useState<string | null>(null)
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)

    const checkAuth = async () => {
      const session = await getSession()
      if (session?.user) {
        const role = (session.user as any).role
        console.log('[Login] User already authenticated, redirecting with role:', role)
        if (role === 'superadmin') {
          router.replace('/superadmin/dashboard')
        } else if (role === 'admin') {
          router.replace('/admin/dashboard')
        } else if (role === 'hr') {
          router.replace('/hr/dashboard')
        } else {
          router.replace('/user/dashboard')
        }
        return
      }
    }

    checkAuth()

    const verified = searchParams.get('verified')
    const message = searchParams.get('message')
    const errorParam = searchParams.get('error')
    const nextParam = searchParams.get('next')
    if (nextParam) setNextUrl(nextParam)

    if (verified === 'true') {
      setSuccess('Email verified successfully! You can now log in.')
    } else if (message) {
      setSuccess(decodeURIComponent(message))
    } else if (errorParam) {
      setError(decodeURIComponent(errorParam))
    }
  }, [searchParams, router])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setError('')
    setSuccess('')

    try {
      const statusRes = await fetch('/api/auth/check-user', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      })

      if (statusRes.ok) {
        const statusData = await statusRes.json()
        if (statusData.exists) {
          if (!statusData.hasPassword) {
            setError('Account not set up. Please check your email for an invitation link to create your account.')
            setIsLoading(false)
            return
          }
          if (!statusData.emailVerified && statusData.role === 'user') {
            setError('Please verify your email address before logging in. Check your email for the verification link.')
            setIsLoading(false)
            return
          }
        }
      }

      const result = await signIn('credentials', {
        email,
        password,
        redirect: false,
      })

      if (result?.error) {
        setError('Invalid email or password')
      } else {
        const session = await getSession()
        if (session?.user) {
          if (nextUrl) {
            router.push(nextUrl)
          } else {
            const role = session.user.role
            console.log('[Login] Redirecting user with role:', role)
            if (role === 'superadmin') {
              router.push('/superadmin/dashboard')
            } else if (role === 'admin') {
              router.push('/admin/dashboard')
            } else if (role === 'hr') {
              router.push('/hr/dashboard')
            } else {
              router.push('/user/dashboard')
            }
          }
        }
      }
    } catch (error) {
      setError('An error occurred. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <Card className="w-full max-w-md border border-white/20 bg-black shadow-2xl">
      <CardHeader className="text-center">
        <div className="mb-6 flex justify-center">
          <div className="relative h-12 w-48">
            <Image
              src="/MachineHackByAIMDark.svg"
              alt="MachineHack logo"
              fill
              className="object-contain"
              priority
            />
          </div>
        </div>
        <div className="mb-2">
          <h1 className="text-3xl font-bold text-white">MachineHack Enterprise</h1>
        </div>
        <CardTitle className="text-2xl text-white">Welcome Back</CardTitle>
        <CardDescription className="text-white/80">
          Sign in to your assessment platform account
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          {mounted && error && (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}
          {mounted && !success && error?.toLowerCase().includes('verify your email') && (
            <div className="flex justify-end">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="mt-2 border-white/40 text-white hover:bg-white/10"
                disabled={isLoading || !email}
                onClick={async () => {
                  setSuccess('')
                  try {
                    const res = await fetch('/api/auth/verify-email/resend', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({ email }),
                    })
                    if (res.ok) {
                      setSuccess('Verification email sent. Please check your inbox.')
                      setError('')
                    } else {
                      const data = await res.json().catch(() => ({}))
                      setError(data.error || 'Failed to send verification email')
                    }
                  } catch {
                    setError('Failed to send verification email')
                  }
                }}
              >
                Resend verification email
              </Button>
            </div>
          )}
          {mounted && success && (
            <Alert>
              <AlertDescription>{success}</AlertDescription>
            </Alert>
          )}

          <div className="space-y-2">
            <Label htmlFor="email" className="text-white">Email</Label>
            <Input
              id="email"
              type="email"
              placeholder="Enter your email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="border-white/30 bg-white/10 text-white placeholder-white/70 focus-visible:ring-white/40"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="password" className="text-white">Password</Label>
            <div className="relative">
              <Input
                id="password"
                type={showPassword ? 'text' : 'password'}
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="border-white/30 bg-white/10 pr-10 text-white placeholder-white/70 focus-visible:ring-white/40"
              />
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="absolute right-0 top-0 h-full px-3 py-2 text-white hover:bg-transparent"
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </Button>
            </div>
          </div>

          <Button
            type="submit"
            className="w-full bg-(--primary) text-white transition-colors hover:bg-(--primary-dark)"
            disabled={isLoading}
          >
            {isLoading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Signing in...
              </>
            ) : (
              'Sign In'
            )}
          </Button>
        </form>

        <div className="mt-6 text-center">
          <Link
            href="/reset-password"
            className="text-sm text-white/80 hover:text-white"
          >
            Forgot your password?
          </Link>
        </div>
      </CardContent>
    </Card>
  )
}

