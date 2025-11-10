'use client'

import { useEffect, useState } from 'react'
import { useSession } from 'next-auth/react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Loader2, Send } from 'lucide-react'
import { toast } from 'sonner'
import { Textarea } from '@/components/ui/textarea'
import { RichTextEditor } from '@/components/ui/rich-text-editor'

export default function AdminSettingsPage() {
  const { data: session } = useSession()
  const [testEmail, setTestEmail] = useState(session?.user?.email || '')
  const [sending, setSending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Templates editor
  const [tplKey, setTplKey] = useState('invite')
  const [tplSubject, setTplSubject] = useState('')
  const [tplHtml, setTplHtml] = useState('')
  const [tplLoading, setTplLoading] = useState(false)

  const loadTemplate = async (key: string) => {
    setTplLoading(true)
    try {
      const res = await fetch(`/api/admin/email-templates?key=${encodeURIComponent(key)}`)
      const data = await res.json()
      if (data?.template) {
        setTplSubject(data.template.subject || '')
        setTplHtml(data.template.html || '')
      } else {
        const d = defaultTemplateForKey(key)
        setTplSubject(d.subject)
        setTplHtml(d.html)
      }
    } finally {
      setTplLoading(false)
    }
  }

  const saveTemplate = async () => {
    setTplLoading(true)
    try {
      const res = await fetch('/api/admin/email-templates', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ key: tplKey, name: toTemplateName(tplKey), subject: tplSubject, html: tplHtml }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data?.error || 'Failed to save template')
      toast.success('Template saved')
    } catch (e: any) {
      toast.error(e.message || 'Failed to save template')
    } finally {
      setTplLoading(false)
    }
  }

  const toTemplateName = (key: string) => {
    const map: Record<string, string> = {
      invite: 'Assessment Invitation',
      candidate_invite: 'Candidate Invitation',
      email_verification: 'Email Verification',
      password_reset: 'Password Reset',
      results: 'Assessment Results',
    }
    return map[key] || key
  }

  const defaultTemplateForKey = (key: string): { subject: string; html: string } => {
    switch (key) {
      case 'invite':
        return {
          subject: 'Assessment Invitation: {{assessmentTitle}}',
          html: '<!DOCTYPE html><html><body><h1>Assessment Invitation</h1><p>Hello {{name}},</p><p>You have been invited to take {{assessmentTitle}}.</p><p><a href="{{inviteLink}}">Accept invitation</a></p><p>Login: <a href="{{loginLink}}">{{loginLink}}</a></p></body></html>'
        }
      case 'candidate_invite':
        return {
          subject: "You've Been Invited to Join Our Platform",
          html: `<!DOCTYPE html><html><body><h1>You've Been Invited!</h1><p>Hello {{name}}, invited by {{invitedBy}}.</p><a href="{{inviteLink}}">Accept Invitation</a></body></html>`
        }
      case 'email_verification':
        return {
          subject: 'Verify Your Email Address',
          html: '<!DOCTYPE html><html><body><h1>Verify Your Email</h1><p>Hello {{name}},</p><a href="{{verificationLink}}">Verify Email</a></body></html>'
        }
      case 'password_reset':
        return {
          subject: 'Password Reset Request',
          html: '<!DOCTYPE html><html><body><h1>Password Reset Request</h1><p>Click below:</p><a href="{{resetLink}}">Reset Password</a></body></html>'
        }
      case 'results':
        return {
          subject: 'Assessment Results: {{assignmentTitle}}',
          html: '<!DOCTYPE html><html><body><h1>Assessment Results</h1><p>Hello {{name}},</p><p>Your score: {{score}}/{{maxScore}}</p></body></html>'
        }
      default:
        return { subject: '', html: '' }
    }
  }

  // Load the current template on first render
  useEffect(() => {
    loadTemplate(tplKey)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const handleSendTestEmail = async () => {
    setError(null)
    if (!testEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(testEmail)) {
      setError('Please enter a valid email address')
      return
    }
    setSending(true)
    try {
      const res = await fetch('/api/admin/settings/test-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ to: testEmail }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data?.error || 'Failed to send test email')
      toast.success('Test email sent')
    } catch (e: any) {
      setError(e.message || 'Failed to send test email')
      toast.error(e.message || 'Failed to send test email')
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="container mx-auto p-6">
      <div className="mb-6">
        <h1 className="text-3xl font-bold">Settings</h1>
        <p className="text-muted-foreground">Manage platform settings and utilities.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Account</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div>
              <Label className="text-sm">Name</Label>
              <Input value={session?.user?.name || ''} readOnly className="mt-1" />
            </div>
            <div>
              <Label className="text-sm">Email</Label>
              <Input value={session?.user?.email || ''} readOnly className="mt-1" />
            </div>
            <div>
              <Label className="text-sm">Role</Label>
              <Input value={session?.user?.role || ''} readOnly className="mt-1 capitalize" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Email Utilities</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {error && (
              <Alert variant="destructive">
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}
            <div>
              <Label htmlFor="test-email">Send Test Email</Label>
              <div className="mt-2 flex gap-2 items-center">
                <Input
                  id="test-email"
                  type="email"
                  inputMode="email"
                  value={testEmail}
                  onChange={(e) => setTestEmail(e.target.value)}
                  placeholder="you@example.com"
                />
                <Button onClick={handleSendTestEmail} disabled={sending}>
                  {sending ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Sending
                    </>
                  ) : (
                    <>
                      <Send className="w-4 h-4 mr-2" />
                      Send
                    </>
                  )}
                </Button>
              </div>
            </div>
            <p className="text-sm text-muted-foreground">Uses configured SES settings to send a simple test email.</p>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Email Templates</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div>
                <Label className="text-sm">Template</Label>
                <select
                  className="mt-1 w-full border rounded-md h-9 px-2 bg-background"
                  value={tplKey}
                  onChange={(e) => {
                    const key = e.target.value
                    setTplKey(key)
                    loadTemplate(key)
                  }}
                >
                  <option value="invite">Assessment Invitation</option>
                  <option value="candidate_invite">Candidate Invitation</option>
                  <option value="email_verification">Email Verification</option>
                  <option value="password_reset">Password Reset</option>
                  <option value="results">Assessment Results</option>
                </select>
              </div>
              <div className="md:col-span-2">
                <Label className="text-sm">Subject</Label>
                <Input className="mt-1" value={tplSubject} onChange={(e) => setTplSubject(e.target.value)} placeholder="Subject" />
              </div>
            </div>

            <div>
              <Label className="text-sm">Email Body</Label>
              <RichTextEditor
                className="mt-2"
                content={tplHtml}
                onChange={setTplHtml}
                placeholder="Write email body. Use variables like {{name}}, {{inviteLink}}, {{loginLink}}, {{verificationLink}}, {{resetLink}}, {{assessmentTitle}}."
              />
              <p className="text-xs text-muted-foreground mt-2">Variables supported depend on the template: invite (name, inviteLink, loginLink, assessmentTitle), candidate_invite (name, inviteLink, invitedBy), email_verification (name, verificationLink), password_reset (resetLink), results (name, assignmentTitle, score, maxScore).</p>
            </div>

            <div className="flex gap-2">
              <Button type="button" onClick={saveTemplate} disabled={tplLoading}>
                {tplLoading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}
                Save
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}


