'use client'

import { useEffect, useMemo, useState, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { signIn, getSession } from 'next-auth/react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Clock, ListChecks, Mail, User as UserIcon } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'

function PreviewContent() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const [userInfo, setUserInfo] = useState<{ name?: string; email?: string } | null>(null)
  const [assignment, setAssignment] = useState<{ title: string; description?: string; duration: number; questionCount: number } | null>(null)
  const [error, setError] = useState<string | null>(null)

  const token = searchParams.get('token') || ''
  const assignmentId = searchParams.get('assignmentId') || ''
  const nextUrl = useMemo(() => (assignmentId ? `/assessments/${assignmentId}` : '/user/dashboard'), [assignmentId])

  // Ensure the preview URL includes next param so the embedded login honors it
  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    if (!params.get('next') && assignmentId) {
      params.set('next', nextUrl)
      window.history.replaceState(null, '', `${window.location.pathname}?${params.toString()}`)
    }
  }, [assignmentId, nextUrl])

  useEffect(() => {
    const run = async () => {
      try {
        setError(null)
        // Fetch limited assignment info (public)
        if (assignmentId) {
          const res = await fetch(`/api/assignments/preview?assignmentId=${encodeURIComponent(assignmentId)}`)
          const data = await res.json()
          if (!res.ok) throw new Error(data?.error || 'Failed to load assignment')
          setAssignment(data.assignment)
        }
        // Fetch basic user info using invite token (optional)
        if (token) {
          const res = await fetch(`/api/candidates/validate-invite?token=${encodeURIComponent(token)}`)
          const data = await res.json()
          if (res.ok) {
            setUserInfo({ name: data?.name, email: data?.email })
          }
        }
      } catch (e: any) {
        setError(e.message || 'Failed to load preview')
      }
    }
    run()
  }, [assignmentId, token])

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-2 bg-background">
      {/* Left: Details */}
      <div className="relative bg-muted/30">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(40rem_20rem_at_-10%_-10%,hsl(var(--muted)),transparent),radial-gradient(30rem_20rem_at_120%_10%,hsl(var(--muted)),transparent)]" />
        <div className="relative p-6 md:p-10 lg:p-14 w-full h-full flex items-center">
          <div className="w-full max-w-2xl mx-auto">
            <Card className="shadow-lg border-border">
              <CardHeader className="pb-4">
                <CardTitle className="text-2xl tracking-tight text-foreground">Assessment preview</CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                {error && (
                  <Alert variant="destructive">
                    <AlertDescription>{error}</AlertDescription>
                  </Alert>
                )}

                {/* Candidate */}
                <div className="space-y-2">
                  <div className="text-xs uppercase tracking-wide text-muted-foreground">Candidate</div>
                  <div className="flex items-start gap-3">
                    <div className="mt-0.5 rounded-md bg-muted p-2 text-muted-foreground">
                      <UserIcon className="h-4 w-4" />
                    </div>
                    <div className="space-y-0.5">
                      <div className="text-base font-semibold leading-6 text-foreground">{userInfo?.name || '—'}</div>
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <Mail className="h-4 w-4" />
                        <span>{userInfo?.email || '—'}</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Assessment */}
                <div className="space-y-3">
                  <div className="text-xs uppercase tracking-wide text-muted-foreground">Assessment</div>
                  <div className="text-xl font-semibold text-foreground">{assignment?.title || 'Assessment'}</div>
                  {assignment?.description && (
                    <div className="text-sm leading-6 text-foreground bg-muted rounded-md p-3 border border-border">
                      {assignment.description}
                    </div>
                  )}
                  <div className="flex flex-wrap gap-2">
                    <Badge variant="secondary" className="gap-1.5">
                      <Clock className="h-3.5 w-3.5" />
                      {assignment?.duration ? `${assignment.duration} min` : '—'}
                    </Badge>
                    <Badge variant="secondary" className="gap-1.5">
                      <ListChecks className="h-3.5 w-3.5" />
                      {typeof assignment?.questionCount === 'number' ? `${assignment.questionCount} questions` : '—'}
                    </Badge>
                  </div>
                </div>

                {/* Description */}
                <div className="pt-1 text-sm text-muted-foreground leading-6">
                  This is your assessment test. Please log in to begin. Your timer starts when you reach the assessment page. Ensure a stable internet connection and avoid closing or refreshing your browser during the test.
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      {/* Right: Login */}
      <div className="relative">
        <div className="absolute inset-0 bg-gradient-to-b from-muted/30 via-background to-muted/30" />
        <div className="relative p-6 md:p-10 lg:p-14 min-h-full flex items-center justify-center">
          <div className="w-full max-w-md">
            <InlineLogin nextUrl={nextUrl} />
          </div>
        </div>
      </div>
    </div>
  )
}

export default function AssessmentPreviewPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center bg-background text-foreground">Loading…</div>}>
      <PreviewContent />
    </Suspense>
  )
}

function InlineLogin({ nextUrl }: { nextUrl: string | null }) {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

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
            setError('Account not set up. Please check your email for the setup link.')
            setIsLoading(false)
            return
          }
          if (!statusData.emailVerified && statusData.role === 'user') {
            setError('Please verify your email address before logging in.')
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
          router.push('/user/dashboard')
        }
      }
    } catch (e) {
      setError('An error occurred. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <Card className="border-border shadow-lg">
      <CardHeader className="pb-3">
        <CardTitle className="text-2xl tracking-tight text-foreground">Welcome Back</CardTitle>
      </CardHeader>
      <CardContent>
        {error && (
          <Alert variant="destructive" className="mb-4">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
        {success && (
          <Alert className="mb-4">
            <AlertDescription>{success}</AlertDescription>
          </Alert>
        )}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <label className="text-sm font-medium text-foreground">Email</label>
            <Input
              type="email"
              placeholder="Enter your email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="bg-background text-foreground"
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium text-foreground">Password</label>
            <Input
              type="password"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={6}
              className="bg-background text-foreground"
            />
          </div>
          <Button type="submit" className="w-full" disabled={isLoading}>
            {isLoading ? 'Signing in…' : 'Sign In'}
          </Button>
          <div className="text-xs text-muted-foreground text-center">
            Need help? Contact your recruiter to re-send the setup link.
          </div>
        </form>
      </CardContent>
    </Card>
  )
}


