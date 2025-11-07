'use client'

import { useState, useEffect, Suspense } from 'react'
import { signIn, getSession } from 'next-auth/react'
import { useRouter, useSearchParams } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { FileText, Eye, EyeOff, Loader2 } from 'lucide-react'
import Link from 'next/link'

function LoginForm() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const router = useRouter()
  const searchParams = useSearchParams()

  // Check for URL parameters using Next.js useSearchParams (SSR-safe)
  const [nextUrl, setNextUrl] = useState<string | null>(null)
  const [mounted, setMounted] = useState(false)
  
  useEffect(() => {
    setMounted(true)
    
    // Check if user is already authenticated and redirect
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
      // Check user status first to provide better error messages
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
          // Require email verification only for candidate users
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
        // Get the session to determine redirect
        const session = await getSession()
        if (session?.user) {
          // If a next URL is provided, prefer it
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
    <div className="relative min-h-screen w-full overflow-hidden bg-yellow-50">
      

      {/* Content grid: image left (lg+), form right */}
      <div className="relative z-10 flex min-h-screen items-center p-6">
        <div className="mx-auto w-full max-w-7xl grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
          {/* Left visual/image area */}
          <div className="hidden lg:block">
            <div className="relative h-[420px] rounded-xl overflow-hidden border border-white/20 bg-white/10 backdrop-blur-sm shadow-lg">
              <img
                src="/Gemini_Generated_Image_3ebtho3ebtho3ebt.png"
                alt="AI-powered assessment platform"
                className="absolute inset-0 h-full w-full object-cover opacity-90"
                aria-hidden="true"
              />
            </div>
          </div>

          {/* Right: login form pushed to the right */}
          <div className="flex w-full justify-end">
            <Card className="w-full max-w-md backdrop-blur-lg border border-white/30 shadow-2xl" style={{ background: "color-mix(in oklab, var(--black) 50%, transparent)" }}>
            <CardHeader className="text-center">
              <div className="flex justify-center mb-4">
                <div className="w-12 h-12 bg-white rounded-lg flex items-center justify-center">
                  <FileText className="w-7 h-7 text-[var(--black)]" />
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
                      className="mt-2"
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
                    className="bg-white/10 border-white/30 text-white placeholder-white/70 focus-visible:ring-white/40"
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
                      className="bg-white/10 border-white/30 text-white placeholder-white/70 focus-visible:ring-white/40 pr-10"
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent text-white"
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
                  className="w-full"
                  style={{ background: "var(--black)", color: "white" }}
                  disabled={isLoading}
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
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

              <div className="mt-6 p-4 bg-white/10 rounded-lg border border-white/20">
                <h4 className="font-medium text-sm mb-2 text-white">Demo Accounts:</h4>
                <div className="text-xs text-white/80 space-y-1">
                  <div><strong>Admin:</strong> admin@assessment.com / admin123</div>
                  <div><strong>HR:</strong> hr@assessment.com / hr123</div>
                  <div><strong>User:</strong> john@example.com / user123</div>
                </div>
              </div>
            </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  )
}

export default function LoginPage() {
  return (
    <Suspense fallback={
      <div className="relative min-h-screen w-full overflow-hidden flex items-center justify-center">
        <div className="text-white">Loading...</div>
      </div>
    }>
      <LoginForm />
    </Suspense>
  )
}
