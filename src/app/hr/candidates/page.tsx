'use client'

import { useEffect, useState, useCallback } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Eye, UserPlus, Loader2, Trash2 } from 'lucide-react'
import Link from 'next/link'
import Pagination from '@/components/Pagination'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { ConfirmDialog } from '@/components/ui/confirm-dialog'
import { toast } from 'sonner'

interface Candidate {
  _id: string
  name: string
  email: string
  role: string
  emailVerified?: boolean
  createdAt?: string
}

export default function HRCandidatesPage() {
  const { status } = useSession()
  const router = useRouter()

  const [candidates, setCandidates] = useState<Candidate[]>([])
  const [error, setError] = useState<string | null>(null)
  const [initialLoading, setInitialLoading] = useState(true)
  const [loading, setLoading] = useState(false)

  const [currentPage, setCurrentPage] = useState(1)
  const [itemsPerPage, setItemsPerPage] = useState(10)
  const [totalItems, setTotalItems] = useState(0)
  const [totalPages, setTotalPages] = useState(0)
  
  // Invite dialog state
  const [inviteDialogOpen, setInviteDialogOpen] = useState(false)
  const [inviteEmail, setInviteEmail] = useState('')
  const [inviteName, setInviteName] = useState('')
  const [inviteLoading, setInviteLoading] = useState(false)
  const [inviteError, setInviteError] = useState<string | null>(null)
  const [inviteSuccess, setInviteSuccess] = useState<string | null>(null)

  // Delete confirm dialog state
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [confirmUserId, setConfirmUserId] = useState<string | null>(null)
  const [confirmUserLabel, setConfirmUserLabel] = useState<string>('this candidate')

  const fetchCandidates = useCallback(async (isInitial = false) => {
    try {
      if (isInitial) setInitialLoading(true)
      else setLoading(true)
      setError(null)

      const searchParams = new URLSearchParams({
        role: 'user',
        page: String(currentPage),
        limit: String(itemsPerPage),
      })

      const res = await fetch(`/api/users?${searchParams.toString()}`)
      if (!res.ok) throw new Error('Failed to fetch candidates')
      const data = await res.json()
      setCandidates(data.users)
      setTotalItems(data.pagination.total)
      setTotalPages(data.pagination.pages)
    } catch (e) {
      setError('Failed to load candidates')
    } finally {
      if (isInitial) setInitialLoading(false)
      else setLoading(false)
    }
  }, [currentPage, itemsPerPage])

  useEffect(() => {
    if (status === 'authenticated') {
      fetchCandidates(true)
    }
  }, [status, fetchCandidates])

  useEffect(() => {
    if (status === 'authenticated' && !initialLoading) {
      fetchCandidates(false)
    }
  }, [currentPage, itemsPerPage, status, initialLoading, fetchCandidates])

  const handleInviteCandidate = async (e: React.FormEvent) => {
    e.preventDefault()
    setInviteError(null)
    setInviteSuccess(null)

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!inviteEmail || !emailRegex.test(inviteEmail.trim())) {
      setInviteError('Please enter a valid email address')
      return
    }
    if (!inviteName || inviteName.trim().length < 1) {
      setInviteError('Please enter the candidate name')
      return
    }

    setInviteLoading(true)
    try {
      const res = await fetch('/api/candidates/invite', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: inviteEmail.trim(),
          name: inviteName.trim(),
        }),
      })

      const data = await res.json()
      if (!res.ok) {
        throw new Error(data?.error || 'Failed to send invitation')
      }

      setInviteSuccess('Invitation sent successfully!')
      toast.success('Invitation sent successfully')
      setInviteEmail('')
      setInviteName('')
      
      // Refresh candidates list
      setTimeout(() => {
        fetchCandidates(false)
        setInviteDialogOpen(false)
        setInviteSuccess(null)
      }, 1500)
    } catch (err: any) {
      setInviteError(err.message || 'Failed to send invitation')
    } finally {
      setInviteLoading(false)
    }
  }

  const handleDeleteCandidate = async (userId: string) => {
    try {
      setLoading(true)
      const res = await fetch(`/api/users?id=${encodeURIComponent(userId)}`, { method: 'DELETE' })
      const data = await res.json()
      if (!res.ok) {
        throw new Error(data?.error || 'Failed to delete user')
      }
      toast.success('User deleted successfully')
      fetchCandidates(false)
    } catch (e: any) {
      toast.error(e.message || 'Failed to delete user')
    } finally {
      setLoading(false)
    }
  }

  const openDeleteConfirm = (userId: string, label: string) => {
    setConfirmUserId(userId)
    setConfirmUserLabel(label)
    setConfirmOpen(true)
  }

  if (status === 'unauthenticated') {
    router.push('/login')
    return null
  }

  if (initialLoading) {
    return (
      <div className="container mx-auto p-6 hr-theme">
        <div className="flex items-center justify-center h-64">
          <div className="text-lg">Loading candidates...</div>
        </div>
      </div>
    )
  }

  return (
    <div className="container mx-auto p-6 hr-theme">
      {error && (
        <div className="mb-6 p-4 rounded-md" style={{ backgroundColor: 'var(--hr-peach-light)', borderColor: 'var(--hr-peach-dark)' }}>
          <p className="hr-text-primary">{error}</p>
        </div>
      )}

      <Card className="hr-card">
        <CardHeader className="hr-card-header">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="hr-text-primary">Candidates</CardTitle>
              <CardDescription className="hr-text-secondary">All registered candidates</CardDescription>
            </div>
            <Button
              onClick={() => setInviteDialogOpen(true)}
              className="hr-btn-primary"
              size="sm"
            >
              <UserPlus className="w-4 h-4 mr-2" />
              Invite Candidate
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="relative">
            {loading && (
              <div className="absolute inset-0 bg-background/50 backdrop-blur-sm flex items-center justify-center z-10 rounded-lg">
                <div className="flex items-center gap-2 bg-card border border-border px-4 py-2 rounded-lg shadow-lg">
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-primary"></div>
                  <span className="text-sm text-foreground">Loading...</span>
                </div>
              </div>
            )}

            <Table>
              <TableHeader>
                <TableRow className="hr-border-primary">
                  <TableHead className="hr-text-primary font-semibold">Name</TableHead>
                  <TableHead className="hr-text-primary font-semibold">Email</TableHead>
                  <TableHead className="hr-text-primary font-semibold">Role</TableHead>
                  <TableHead className="hr-text-primary font-semibold">Email Verified</TableHead>
                  <TableHead className="hr-text-primary font-semibold">Joined</TableHead>
                  <TableHead className="hr-text-primary font-semibold">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {candidates.map((u) => (
                  <TableRow key={u._id} className="hr-border-subtle">
                    <TableCell className="hr-text-primary">{u.name}</TableCell>
                    <TableCell className="hr-text-secondary">{u.email}</TableCell>
                    <TableCell>
                      <Badge className={u.role === 'user' ? 'bg-blue-100 text-blue-800 capitalize' : 'hr-badge-secondary capitalize'}>{u.role}</Badge>
                    </TableCell>
                    <TableCell>
                      <Badge 
                        className={u.emailVerified ? "bg-green-100 text-green-800" : "bg-yellow-100 text-yellow-800"}
                      >
                        {u.emailVerified ? 'Verified' : 'Pending'}
                      </Badge>
                    </TableCell>
                    <TableCell className="hr-text-secondary">{u.createdAt ? new Date(u.createdAt).toLocaleDateString() : '-'}</TableCell>
                    <TableCell className="flex gap-2">
                      <Link href={`/hr/candidates/${u._id}`}>
                        <Button size="sm" className="hr-btn-primary">
                          <Eye className="w-4 h-4 mr-1" />
                          View
                        </Button>
                      </Link>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => openDeleteConfirm(u._id, `${u.name} (${u.email})`)}
                        title="Delete candidate"
                      >
                        <Trash2 className="w-4 h-4 mr-1" />
                        Delete
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            totalItems={totalItems}
            itemsPerPage={itemsPerPage}
            onPageChange={setCurrentPage}
            onItemsPerPageChange={setItemsPerPage}
            isLoading={loading}
            theme="hr"
            className="mt-4"
          />
        </CardContent>
      </Card>

      {/* Invite Candidate Dialog */}
      <Dialog open={inviteDialogOpen} onOpenChange={setInviteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Invite Candidate</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleInviteCandidate} className="space-y-4">
            {inviteError && (
              <Alert variant="destructive">
                <AlertDescription>{inviteError}</AlertDescription>
              </Alert>
            )}
            {inviteSuccess && (
              <Alert>
                <AlertDescription>{inviteSuccess}</AlertDescription>
              </Alert>
            )}
            
            <div className="space-y-2">
              <Label htmlFor="invite-name">Candidate Name</Label>
              <Input
                id="invite-name"
                type="text"
                value={inviteName}
                onChange={(e) => setInviteName(e.target.value)}
                placeholder="Enter candidate's full name"
                required
                disabled={inviteLoading}
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="invite-email">Email Address</Label>
              <Input
                id="invite-email"
                type="email"
                inputMode="email"
                pattern="^[^\s@]+@[^\s@]+\.[^\s@]+$"
                title="Please enter a valid email address (e.g. name@example.com)"
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
                placeholder="Enter candidate's email address"
                required
                disabled={inviteLoading}
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setInviteDialogOpen(false)
                  setInviteEmail('')
                  setInviteName('')
                  setInviteError(null)
                  setInviteSuccess(null)
                }}
                disabled={inviteLoading}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={inviteLoading}>
                {inviteLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Sending...
                  </>
                ) : (
                  'Send Invitation'
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="Delete candidate"
        description={`Are you sure you want to delete ${confirmUserLabel}? This action cannot be undone.`}
        confirmText="Delete"
        confirmVariant="destructive"
        loadingText="Deleting..."
        onConfirm={async () => {
          if (!confirmUserId) return
          await handleDeleteCandidate(confirmUserId)
        }}
      />
    </div>
  )
}


