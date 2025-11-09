'use client'

import { useEffect, useState } from 'react'
import { useSession } from 'next-auth/react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Loader2, RefreshCcw } from 'lucide-react'
import { toast } from 'sonner'
import RaiseTicket from '@/components/RaiseTicket'

function generateDicebearThumb(seed: string, size = 160) {
  // DiceBear Thumbs documentation: https://www.dicebear.com/styles/thumbs/
  const base = 'https://api.dicebear.com/9.x/thumbs/svg'
  const params = new URLSearchParams({ seed, size: String(size) })
  return `${base}?${params.toString()}`
}

export default function ProfilePage() {
  const { status, update } = useSession()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [role, setRole] = useState('')
  const [avatarUrl, setAvatarUrl] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const load = async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/profile')
      const data = await res.json()
      if (!res.ok) throw new Error(data?.error || 'Failed to load profile')
      setName(data.user.name || '')
      setEmail(data.user.email || '')
      setRole(data.user.role || '')
      setAvatarUrl(data.user.avatarUrl || generateDicebearThumb(data.user.email || data.user._id))
    } catch (e: any) {
      setError(e.message || 'Failed to load profile')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (status === 'authenticated') load()
  }, [status])

  const regenerateAvatar = () => {
    const seed = `${email}-${Date.now()}`
    setAvatarUrl(generateDicebearThumb(seed))
  }

  const save = async () => {
    setSaving(true)
    try {
      const res = await fetch('/api/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, avatarUrl }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data?.error || 'Failed to save profile')
      toast.success('Profile updated')
      // update next-auth session so sidebar and header reflect new name immediately
      try {
        await update?.({ name })
      } catch {}
    } catch (e: any) {
      toast.error(e.message || 'Failed to save profile')
    } finally {
      setSaving(false)
    }
  }

  if (status === 'unauthenticated') return null
  if (loading) {
    return (
      <div className="container mx-auto p-6">
        <div className="flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin" /> Loading...</div>
      </div>
    )
  }

  return (
    <div className="container mx-auto p-6">
      {error && (
        <Alert className="mb-4" variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>
      )}
      <Card>
        <CardHeader>
          <CardTitle>Profile</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="flex items-start gap-6">
            <div>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={avatarUrl} alt="Avatar" className="w-40 h-40 rounded-lg border border-border bg-card" />
              <Button type="button" variant="outline" size="sm" className="mt-2" onClick={regenerateAvatar}>
                <RefreshCcw className="w-4 h-4 mr-2" /> Generate Avatar
              </Button>
            </div>
            <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1">Name</label>
                <Input value={name} onChange={(e) => setName(e.target.value)} />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Email</label>
                <Input value={email} readOnly />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Role</label>
                <Input value={role} readOnly className="capitalize" />
              </div>
            </div>
          </div>
          <div className="flex justify-end">
            <Button onClick={save} disabled={saving}>{saving ? 'Saving…' : 'Save Changes'}</Button>
          </div>
        </CardContent>
      </Card>

      {/* Raise Ticket Section - Only for Admin and HR */}
      {(role === 'admin' || role === 'hr') && (
        <div className="mt-6">
          <RaiseTicket />
        </div>
      )}
    </div>
  )
}


