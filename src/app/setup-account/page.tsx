'use client'

import { useState, useEffect, Suspense } from 'react'
import { signIn, signOut, getSession } from 'next-auth/react'
import { useRouter, useSearchParams } from 'next/navigation'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Alert, AlertDescription } from '@/components/ui/alert'

function SetupAccountForm() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const [token, setToken] = useState<string>('')
  const [email, setEmail] = useState('')
  const [name, setName] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    const ensureLoggedOut = async () => {
      const session = await getSession()
      if (session) {
        await signOut({ redirect: false })
      }
    }

    void ensureLoggedOut()
  }, [])

  useEffect(() => {
    const t = searchParams.get('token') || ''
    setToken(t)
    if (t) {
      validateToken(t)
    }
  }, [searchParams])

  const validateToken = async (tokenValue: string) => {
    try {
      const res = await fetch(`/api/candidates/validate-invite?token=${tokenValue}`)
      if (!res.ok) {
        const data = await res.json()
        setError(data?.error || 'Invalid or expired invitation token')
      } else {
        const data = await res.json()
        if (data.email) {
          setEmail(data.email)
        }
        if (data.name) {
          setName((prev) => prev || data.name)
        }
      }
    } catch (err) {
      setError('Failed to validate invitation token')
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setSuccess(null)

    if (!token) {
      setError('Invalid or missing invitation token')
      return
    }
    if (!name || name.trim().length < 1) {
      setError('Name is required')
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
      const res = await fetch('/api/candidates/accept-invite', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, name: name.trim(), password }),
      })

      const data = await res.json()
      if (!res.ok) {
        throw new Error(data?.error || 'Failed to complete setup')
      }

      const accountEmail = data?.user?.email || email

      let loginSuccess = false
      if (accountEmail) {
        const loginResult = await signIn('credentials', {
          email: accountEmail,
          password,
          redirect: false,
        })

        if (!loginResult?.error) {
          loginSuccess = true
        }
      }

      if (loginSuccess) {
        setSuccess('Account created! Redirecting to your dashboard…')
        router.replace('/user/dashboard')
      } else {
        setSuccess('Account created and verified! Please sign in with your new password.')
        router.push('/login')
      }
    } catch (err: any) {
      setError(err.message || 'Something went wrong')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>Set up your account</CardTitle>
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
            <div>
              <label className="block text-sm font-medium mb-1">Full Name</label>
              <Input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter your full name"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Set password</label>
              <Input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password (min 6 characters)"
                required
                minLength={6}
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Confirm password</label>
              <Input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter password"
                required
                minLength={6}
              />
            </div>
            <Button type="submit" className="w-full" disabled={loading || !token}>
              {loading ? 'Creating account…' : 'Complete setup'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}

export default function SetupAccountPage() {
  return (
    <Suspense fallback={
      <div className="flex items-center justify-center min-h-screen bg-gray-50">
        <div className="text-lg">Loading...</div>
      </div>
    }>
      <SetupAccountForm />
    </Suspense>
  )
}


