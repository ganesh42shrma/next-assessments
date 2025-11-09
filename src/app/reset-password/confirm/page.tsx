'use client'

import { useState, useEffect, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Image from 'next/image'
import Link from 'next/link'
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Eye, EyeOff, Loader2, ArrowLeft } from 'lucide-react'
import { ThemeToggle } from '@/components/ThemeToggle'

function ResetPasswordConfirmForm() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [token, setToken] = useState<string>('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    const t = searchParams.get('token') || ''
    setToken(t)
  }, [searchParams])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setSuccess(null)

    if (!token) {
      setError('Invalid or missing reset token')
      return
    }
    if (!password || password.length < 6) {
      setError('Password must be at least 6 characters')
      return
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match')
      return
    }

    setLoading(true)
    try {
      const res = await fetch('/api/auth/reset-password/confirm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, newPassword: password }),
      })

      const data = await res.json()
      if (!res.ok) {
        throw new Error(data?.message || 'Failed to reset password')
      }

      setSuccess('Password has been reset. Redirecting to login…')
      setTimeout(() => router.push('/login'), 1500)
    } catch (err: any) {
      setError(err.message || 'Something went wrong')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="relative min-h-screen w-full overflow-hidden bg-gradient-to-br from-background via-muted/50 to-muted dark:from-black dark:via-neutral-950 dark:to-neutral-900 text-foreground">
      <div className="relative z-10 flex min-h-screen flex-col">
        <header className="w-full border-b border-border bg-background/80 dark:bg-black/40 backdrop-blur-md">
          <div className="mx-auto flex w-full max-w-6xl flex-col gap-3 px-4 py-6 text-center sm:gap-4 sm:px-6 sm:py-8 md:py-10 lg:flex-row lg:items-center lg:justify-between lg:text-left">
            <div className="flex items-start justify-between lg:justify-start lg:flex-col lg:items-start">
              <div className="flex-1">
                <p className="text-xs uppercase tracking-[0.25em] text-primary sm:text-sm">MachineHack Enterprise</p>
                <h1 className="mt-2 text-2xl font-bold text-foreground sm:mt-3 sm:text-3xl md:text-4xl">Set New Password</h1>
              </div>
              <div className="lg:hidden">
                <ThemeToggle />
              </div>
            </div>
            <div className="flex items-center justify-between lg:flex-col lg:items-end lg:justify-start">
              <p className="text-sm text-muted-foreground sm:text-base lg:max-w-sm">
                Enter your new password below to complete the reset process.
              </p>
              <div className="hidden lg:block">
                <ThemeToggle />
              </div>
            </div>
          </div>
        </header>

        <main className="flex flex-1 items-center px-4 pb-8 pt-4 sm:px-6 sm:pb-12 sm:pt-6">
          <div className="mx-auto flex w-full max-w-md items-center justify-center">
            <Card className="w-full max-w-md border border-border bg-card shadow-2xl">
              <CardHeader className="text-center px-4 pt-6 sm:px-6 sm:pt-8">
                <div className="mb-4 flex justify-center sm:mb-6">
                  <div className="relative h-10 w-40 sm:h-12 sm:w-48">
                    <Image
                      src="/MachineHackByAIMDark.svg"
                      alt="MachineHack logo"
                      fill
                      className="object-contain dark:invert-0 invert"
                      priority
                    />
                  </div>
                </div>
                <div className="mb-2">
                  <h1 className="text-2xl font-bold text-card-foreground sm:text-3xl">MachineHack Enterprise</h1>
                </div>
                <CardTitle className="text-xl text-card-foreground sm:text-2xl">Set New Password</CardTitle>
                <CardDescription className="text-sm text-muted-foreground sm:text-base">
                  Enter your new password below
                </CardDescription>
              </CardHeader>
              <CardContent className="px-4 pb-6 sm:px-6 sm:pb-8">
                {error && (
                  <Alert variant="destructive" className="mb-4 text-sm">
                    <AlertDescription className="text-xs sm:text-sm">{error}</AlertDescription>
                  </Alert>
                )}
                {success && (
                  <Alert className="mb-4 bg-emerald-500/10 border-emerald-500/20">
                    <AlertDescription className="text-xs text-emerald-700 dark:text-emerald-200 sm:text-sm">{success}</AlertDescription>
                  </Alert>
                )}

                <form onSubmit={handleSubmit} className="space-y-3 sm:space-y-4">
                  <div className="space-y-1.5 sm:space-y-2">
                    <Label htmlFor="password" className="text-sm text-foreground sm:text-base">New Password</Label>
                    <div className="relative">
                      <Input
                        id="password"
                        type={showPassword ? 'text' : 'password'}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Enter new password"
                        required
                        className="h-10 border-input bg-background pr-10 text-sm text-foreground placeholder:text-muted-foreground focus-visible:ring-ring sm:h-11 sm:text-base"
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="absolute right-0 top-0 h-full px-3 py-2 text-foreground hover:bg-transparent"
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
                  <div className="space-y-1.5 sm:space-y-2">
                    <Label htmlFor="confirmPassword" className="text-sm text-foreground sm:text-base">Confirm Password</Label>
                    <div className="relative">
                      <Input
                        id="confirmPassword"
                        type={showConfirmPassword ? 'text' : 'password'}
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="Re-enter new password"
                        required
                        className="h-10 border-input bg-background pr-10 text-sm text-foreground placeholder:text-muted-foreground focus-visible:ring-ring sm:h-11 sm:text-base"
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="absolute right-0 top-0 h-full px-3 py-2 text-foreground hover:bg-transparent"
                        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      >
                        {showConfirmPassword ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </Button>
                    </div>
                  </div>
                  <Button
                    type="submit"
                    className="mt-4 h-10 w-full bg-primary text-sm text-primary-foreground transition-colors hover:bg-primary/90 sm:h-11 sm:text-base"
                    disabled={loading}
                  >
                    {loading ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Setting password...
                      </>
                    ) : (
                      'Set Password'
                    )}
                  </Button>
                </form>

                <div className="mt-4 text-center sm:mt-6">
                  <Link
                    href="/login"
                    className="inline-flex items-center text-xs text-muted-foreground hover:text-foreground sm:text-sm"
                  >
                    <ArrowLeft className="mr-1 h-3 w-3 sm:h-4 sm:w-4" />
                    Back to Login
                  </Link>
                </div>
              </CardContent>
            </Card>
          </div>
        </main>

        <footer className="border-t border-border bg-background/80 dark:bg-black/40 backdrop-blur-md">
          <div className="mx-auto flex w-full max-w-6xl flex-col gap-3 px-4 py-4 text-center text-xs text-muted-foreground sm:px-6 sm:py-6 sm:text-sm md:flex-row md:items-center md:justify-between md:text-left">
            <span>&copy; {new Date().getFullYear()} MachineHack. All rights reserved.</span>
            <div className="flex flex-wrap justify-center gap-3 sm:gap-4 md:justify-end">
              <a href="/privacy" className="transition-colors hover:text-foreground">Privacy</a>
              <a href="/terms" className="transition-colors hover:text-foreground">Terms</a>
              <a href="mailto:support@machinehack.com" className="transition-colors hover:text-foreground">Support</a>
            </div>
          </div>
        </footer>
      </div>
    </div>
  )
}

export default function ResetPasswordConfirmPage() {
  return (
    <Suspense
      fallback={
        <div className="relative flex min-h-screen w-full items-center justify-center overflow-hidden bg-gradient-to-br from-black via-neutral-950 to-neutral-900">
          <div className="text-white">Loading...</div>
        </div>
      }
    >
      <ResetPasswordConfirmForm />
    </Suspense>
  )
}
