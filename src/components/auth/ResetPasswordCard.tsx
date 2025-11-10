'use client'

import { useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Loader2, ArrowLeft } from 'lucide-react'

export function ResetPasswordCard() {
  const [email, setEmail] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setError('')
    setSuccess(false)

    try {
      const res = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      })

      const data = await res.json()

      if (!res.ok) {
        throw new Error(data?.error || 'Failed to send reset email')
      }

      setSuccess(true)
    } catch (error: any) {
      setError(error.message || 'An error occurred. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }

  if (success) {
    return (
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
          <CardTitle className="text-xl text-card-foreground sm:text-2xl">Check Your Email</CardTitle>
          <CardDescription className="text-sm text-muted-foreground sm:text-base mt-2">
            We&apos;ve sent a password reset link to {email}
          </CardDescription>
        </CardHeader>
        <CardContent className="px-4 pb-6 sm:px-6 sm:pb-8">
          <Alert className="mb-4 bg-emerald-500/10 border-emerald-500/20">
            <AlertDescription className="text-xs text-emerald-700 dark:text-emerald-200 sm:text-sm">
              If an account with that email exists, a password reset link has been sent. Please check your inbox and follow the instructions.
            </AlertDescription>
          </Alert>
          <div className="space-y-3">
            <p className="text-xs text-muted-foreground sm:text-sm text-center">
              Didn&apos;t receive the email? Check your spam folder or try again.
            </p>
            <div className="flex flex-col gap-2">
              <Button
                type="button"
                variant="outline"
                className="w-full border-border text-foreground hover:bg-muted"
                onClick={() => {
                  setSuccess(false)
                  setEmail('')
                }}
              >
                Try Another Email
              </Button>
              <Link href="/login">
                <Button
                  type="button"
                  variant="ghost"
                  className="w-full text-muted-foreground hover:text-foreground hover:bg-muted"
                >
                  <ArrowLeft className="mr-2 h-4 w-4" />
                  Back to Login
                </Button>
              </Link>
            </div>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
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
        <CardTitle className="text-xl text-card-foreground sm:text-2xl">Reset Password</CardTitle>
        <CardDescription className="text-sm text-muted-foreground sm:text-base">
          Enter your email address and we&apos;ll send you a link to reset your password.
        </CardDescription>
      </CardHeader>
      <CardContent className="px-4 pb-6 sm:px-6 sm:pb-8">
        <form onSubmit={handleSubmit} className="space-y-3 sm:space-y-4">
          {error && (
            <Alert variant="destructive" className="text-sm">
              <AlertDescription className="text-xs sm:text-sm">{error}</AlertDescription>
            </Alert>
          )}

          <div className="space-y-1.5 sm:space-y-2">
            <Label htmlFor="email" className="text-sm text-foreground sm:text-base">Email</Label>
            <Input
              id="email"
              type="email"
              placeholder="Enter your email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="h-10 border-input bg-background text-sm text-foreground placeholder:text-muted-foreground focus-visible:ring-ring sm:h-11 sm:text-base"
            />
          </div>

          <Button
            type="submit"
            className="mt-4 h-10 w-full bg-primary text-sm text-primary-foreground transition-colors hover:bg-primary/90 sm:h-11 sm:text-base"
            disabled={isLoading}
          >
            {isLoading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Sending...
              </>
            ) : (
              'Send Reset Link'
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
  )
}

