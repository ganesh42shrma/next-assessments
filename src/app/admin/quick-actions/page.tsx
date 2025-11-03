'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { toast } from 'sonner'
import { PlusSquare, ClipboardList, Sparkles, Eye, UserPlus, Loader2 } from 'lucide-react'
 

export default function QuickActionsPage() {
  const [latestJobId, setLatestJobId] = useState<string | null>(null)
  
  // Invite dialog state
  const [inviteDialogOpen, setInviteDialogOpen] = useState(false)
  const [inviteEmail, setInviteEmail] = useState('')
  const [inviteName, setInviteName] = useState('')
  const [inviteLoading, setInviteLoading] = useState(false)
  const [inviteError, setInviteError] = useState<string | null>(null)
  const [inviteSuccess, setInviteSuccess] = useState<string | null>(null)

  useEffect(() => {
    const loadJobId = () => {
      try {
        const id = localStorage.getItem('aiGenJobId')
        if (id) setLatestJobId(id)
      } catch {}
    }
    loadJobId()
  }, [])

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
      
      setTimeout(() => {
        setInviteDialogOpen(false)
        setInviteSuccess(null)
      }, 1500)
    } catch (err: any) {
      setInviteError(err.message || 'Failed to send invitation')
    } finally {
      setInviteLoading(false)
    }
  }

  return (
    <div className="container mx-auto p-6">
      <div className="mb-6">
        <h1 className="text-3xl font-bold hr-text-primary">Quick Actions</h1>
        <p className="hr-text-secondary">Jump into common admin tasks.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card className="hr-card">
          <CardHeader className="hr-card-header">
            <CardTitle className="hr-text-primary">Add Question</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="hr-text-secondary mb-3">Create a new assessment question.</p>
            <Button asChild className="hr-btn-primary">
              <Link href="/admin/questions/new">
                <PlusSquare className="w-4 h-4 mr-2" />
                Create Question
              </Link>
            </Button>
          </CardContent>
        </Card>

        <Card className="hr-card">
          <CardHeader className="hr-card-header">
            <CardTitle className="hr-text-primary">Create Assignment</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="hr-text-secondary mb-3">Build and assign a new assessment.</p>
            <Button asChild className="hr-btn-primary">
              <Link href="/admin/assignments/new">
                <ClipboardList className="w-4 h-4 mr-2" />
                New Assignment
              </Link>
            </Button>
          </CardContent>
        </Card>

        <Card className="hr-card">
          <CardHeader className="hr-card-header">
            <CardTitle className="hr-text-primary">AI Generate Questions</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="hr-text-secondary mb-3">Use AI to generate multiple questions from a JD.</p>
            <Button asChild className="hr-btn-primary">
              <Link href="/admin/questions/ai-generation/new">
                <Sparkles className="w-4 h-4 mr-2" />
                AI Generate
              </Link>
            </Button>
            <div className="mt-3">
              {latestJobId ? (
                <Button asChild variant="outline">
                  <Link href={`/admin/questions/ai-generation/review?jobId=${encodeURIComponent(latestJobId)}`}>
                    <Eye className="w-4 h-4 mr-2" />
                    Review Latest Generated
                  </Link>
                </Button>
              ) : (
                <Button variant="outline" disabled>
                  <Eye className="w-4 h-4 mr-2" />
                  Review Latest Generated
                </Button>
              )}
            </div>
          </CardContent>
        </Card>

        <Card className="hr-card">
          <CardHeader className="hr-card-header">
            <CardTitle className="hr-text-primary">Invite Candidate</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="hr-text-secondary mb-3">Invite a new candidate to register.</p>
            <Button 
              onClick={() => setInviteDialogOpen(true)}
              className="hr-btn-primary"
            >
              <UserPlus className="w-4 h-4 mr-2" />
              Invite Candidate
            </Button>
          </CardContent>
        </Card>
      </div>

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
    </div>
  )
}


