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
          html: `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 0; background-color: #f4f4f4; }
    .container { max-width: 600px; margin: 20px auto; background: #ffffff; border-radius: 8px; overflow: hidden; box-shadow: 0 2px 4px rgba(0,0,0,0.1); }
    .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px 20px; text-align: center; }
    .header h1 { margin: 0; font-size: 24px; }
    .content { padding: 30px 20px; }
    .content h2 { color: #333; margin-top: 0; }
    .info-box { background: #f8f9fa; border-left: 4px solid #667eea; padding: 15px; margin: 20px 0; border-radius: 4px; }
    .info-box p { margin: 8px 0; }
    .info-box strong { color: #667eea; }
    .button-container { text-align: center; margin: 30px 0; }
    .button { display: inline-block; padding: 12px 30px; background: #667eea; color: white; text-decoration: none; border-radius: 5px; font-weight: bold; }
    .button:hover { background: #5568d3; }
    .footer { background: #f8f9fa; padding: 20px; text-align: center; color: #666; font-size: 12px; border-top: 1px solid #e0e0e0; }
    .instructions { background: #fff3cd; border-left: 4px solid #ffc107; padding: 15px; margin: 20px 0; border-radius: 4px; }
    .instructions h3 { margin-top: 0; color: #856404; }
    .instructions ul { margin: 10px 0; padding-left: 20px; }
    .instructions li { margin: 5px 0; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>Assessment Invitation</h1>
    </div>
    <div class="content">
      <h2>Hello {{name}}!</h2>
      <p>You have been invited to complete an assessment on our platform.</p>
      
      <div class="info-box">
        <p><strong>Assessment Title:</strong> {{assessmentTitle}}</p>
        <p><strong>Duration:</strong> {{duration}} minutes</p>
        <p><strong>Description:</strong> {{description}}</p>
        <p><strong>Deadline:</strong> {{expiresAt}}</p>
      </div>

      <div class="instructions">
        <h3>Instructions:</h3>
        <ul>
          <li>Click the button below to access your assessment</li>
          <li>Make sure you have a stable internet connection</li>
          <li>Complete all questions within the allocated time</li>
          <li>Review your answers before submitting</li>
        </ul>
      </div>

      <div class="button-container">
        <a href="{{loginLink}}" class="button">Start Assessment</a>
      </div>

      <p style="margin-top: 30px; color: #666; font-size: 14px;">
        If you haven't set up your account yet, please use the link below to create your account first:
      </p>
      <p style="text-align: center;">
        <a href="{{inviteLink}}" style="color: #667eea; text-decoration: underline;">Set up your account</a>
      </p>
    </div>
    <div class="footer">
      <p>This is an automated message. Please do not reply to this email.</p>
      <p>If you have any questions, please contact your administrator.</p>
    </div>
  </div>
</body>
</html>`
        }
      case 'candidate_invite':
        return {
          subject: "You've Been Invited to Join Our Platform",
          html: `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 0; background-color: #f4f4f4; }
    .container { max-width: 600px; margin: 20px auto; background: #ffffff; border-radius: 8px; overflow: hidden; box-shadow: 0 2px 4px rgba(0,0,0,0.1); }
    .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px 20px; text-align: center; }
    .header h1 { margin: 0; font-size: 24px; }
    .content { padding: 30px 20px; }
    .content h2 { color: #333; margin-top: 0; }
    .welcome-box { background: #e7f3ff; border-left: 4px solid #2196F3; padding: 15px; margin: 20px 0; border-radius: 4px; }
    .button-container { text-align: center; margin: 30px 0; }
    .button { display: inline-block; padding: 12px 30px; background: #667eea; color: white; text-decoration: none; border-radius: 5px; font-weight: bold; }
    .button:hover { background: #5568d3; }
    .footer { background: #f8f9fa; padding: 20px; text-align: center; color: #666; font-size: 12px; border-top: 1px solid #e0e0e0; }
    .features { background: #f8f9fa; padding: 20px; margin: 20px 0; border-radius: 4px; }
    .features h3 { margin-top: 0; color: #333; }
    .features ul { margin: 10px 0; padding-left: 20px; }
    .features li { margin: 8px 0; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>Welcome to Our Platform!</h1>
    </div>
    <div class="content">
      <h2>Hello {{name}}!</h2>
      
      <div class="welcome-box">
        <p><strong>{{invitedBy}}</strong> has invited you to join our assessment platform.</p>
      </div>

      <p>You're receiving this invitation because you've been selected to participate in our assessment program. Our platform provides a comprehensive environment for technical and professional evaluations.</p>

      <div class="features">
        <h3>What you can do on our platform:</h3>
        <ul>
          <li>Complete assessments and coding challenges</li>
          <li>Receive detailed feedback on your performance</li>
          <li>Track your progress and results</li>
          <li>Access your assessment history</li>
        </ul>
      </div>

      <div class="button-container">
        <a href="{{inviteLink}}" class="button">Accept Invitation & Set Up Account</a>
      </div>

      <p style="margin-top: 30px; color: #666; font-size: 14px;">
        Click the button above to create your account and get started. The invitation link will expire in 7 days.
      </p>
    </div>
    <div class="footer">
      <p>This is an automated message. Please do not reply to this email.</p>
      <p>If you have any questions, please contact {{invitedBy}} or your administrator.</p>
    </div>
  </div>
</body>
</html>`
        }
      case 'email_verification':
        return {
          subject: 'Verify Your Email Address',
          html: `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 0; background-color: #f4f4f4; }
    .container { max-width: 600px; margin: 20px auto; background: #ffffff; border-radius: 8px; overflow: hidden; box-shadow: 0 2px 4px rgba(0,0,0,0.1); }
    .header { background: linear-gradient(135deg, #10b981 0%, #059669 100%); color: white; padding: 30px 20px; text-align: center; }
    .header h1 { margin: 0; font-size: 24px; }
    .content { padding: 30px 20px; }
    .content h2 { color: #333; margin-top: 0; }
    .info-box { background: #ecfdf5; border-left: 4px solid #10b981; padding: 15px; margin: 20px 0; border-radius: 4px; }
    .info-box p { margin: 8px 0; color: #065f46; }
    .button-container { text-align: center; margin: 30px 0; }
    .button { display: inline-block; padding: 12px 30px; background: #10b981; color: white; text-decoration: none; border-radius: 5px; font-weight: bold; }
    .button:hover { background: #059669; }
    .footer { background: #f8f9fa; padding: 20px; text-align: center; color: #666; font-size: 12px; border-top: 1px solid #e0e0e0; }
    .security-note { background: #fef3c7; border-left: 4px solid #f59e0b; padding: 15px; margin: 20px 0; border-radius: 4px; }
    .security-note p { margin: 8px 0; color: #92400e; font-size: 14px; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>Verify Your Email Address</h1>
    </div>
    <div class="content">
      <h2>Hello {{name}}!</h2>
      <p>Thank you for signing up! To complete your registration and secure your account, please verify your email address.</p>
      
      <div class="info-box">
        <p><strong>Why verify your email?</strong></p>
        <p>Email verification helps us ensure the security of your account and allows you to receive important notifications about your assessments.</p>
      </div>

      <div class="button-container">
        <a href="{{verificationLink}}" class="button">Verify Email Address</a>
      </div>

      <p style="margin-top: 30px; color: #666; font-size: 14px;">
        If the button doesn't work, you can copy and paste this link into your browser:
      </p>
      <p style="word-break: break-all; color: #667eea; font-size: 12px; text-align: center;">
        {{verificationLink}}
      </p>

      <div class="security-note">
        <p><strong>Security Note:</strong> This verification link will expire in 24 hours. If you didn't create an account, please ignore this email.</p>
      </div>
    </div>
    <div class="footer">
      <p>This is an automated message. Please do not reply to this email.</p>
      <p>If you have any questions, please contact support.</p>
    </div>
  </div>
</body>
</html>`
        }
      case 'password_reset':
        return {
          subject: 'Password Reset Request',
          html: `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 0; background-color: #f4f4f4; }
    .container { max-width: 600px; margin: 20px auto; background: #ffffff; border-radius: 8px; overflow: hidden; box-shadow: 0 2px 4px rgba(0,0,0,0.1); }
    .header { background: linear-gradient(135deg, #f59e0b 0%, #d97706 100%); color: white; padding: 30px 20px; text-align: center; }
    .header h1 { margin: 0; font-size: 24px; }
    .content { padding: 30px 20px; }
    .content h2 { color: #333; margin-top: 0; }
    .warning-box { background: #fef3c7; border-left: 4px solid #f59e0b; padding: 15px; margin: 20px 0; border-radius: 4px; }
    .warning-box p { margin: 8px 0; color: #92400e; }
    .button-container { text-align: center; margin: 30px 0; }
    .button { display: inline-block; padding: 12px 30px; background: #f59e0b; color: white; text-decoration: none; border-radius: 5px; font-weight: bold; }
    .button:hover { background: #d97706; }
    .footer { background: #f8f9fa; padding: 20px; text-align: center; color: #666; font-size: 12px; border-top: 1px solid #e0e0e0; }
    .security-note { background: #fee2e2; border-left: 4px solid #ef4444; padding: 15px; margin: 20px 0; border-radius: 4px; }
    .security-note p { margin: 8px 0; color: #991b1b; font-size: 14px; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>Password Reset Request</h1>
    </div>
    <div class="content">
      <h2>Hello!</h2>
      <p>We received a request to reset your password. If you made this request, click the button below to create a new password.</p>
      
      <div class="warning-box">
        <p><strong>Important:</strong> This password reset link will expire in 1 hour for security reasons.</p>
      </div>

      <div class="button-container">
        <a href="{{resetLink}}" class="button">Reset Password</a>
      </div>

      <p style="margin-top: 30px; color: #666; font-size: 14px;">
        If the button doesn't work, you can copy and paste this link into your browser:
      </p>
      <p style="word-break: break-all; color: #667eea; font-size: 12px; text-align: center;">
        {{resetLink}}
      </p>

      <div class="security-note">
        <p><strong>Didn't request this?</strong> If you didn't request a password reset, please ignore this email. Your password will remain unchanged. If you're concerned about your account security, please contact support immediately.</p>
      </div>
    </div>
    <div class="footer">
      <p>This is an automated message. Please do not reply to this email.</p>
      <p>For security reasons, never share your password reset link with anyone.</p>
    </div>
  </div>
</body>
</html>`
        }
      case 'results':
        return {
          subject: 'Assessment Results: {{assignmentTitle}}',
          html: `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 0; background-color: #f4f4f4; }
    .container { max-width: 600px; margin: 20px auto; background: #ffffff; border-radius: 8px; overflow: hidden; box-shadow: 0 2px 4px rgba(0,0,0,0.1); }
    .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px 20px; text-align: center; }
    .header h1 { margin: 0; font-size: 24px; }
    .content { padding: 30px 20px; }
    .content h2 { color: #333; margin-top: 0; }
    .score-container { text-align: center; margin: 30px 0; }
    .score-circle { display: inline-block; width: 120px; height: 120px; border-radius: 50%; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; display: flex; align-items: center; justify-content: center; flex-direction: column; margin: 0 auto; }
    .score-value { font-size: 36px; font-weight: bold; }
    .score-label { font-size: 14px; opacity: 0.9; }
    .info-box { background: #f8f9fa; border-left: 4px solid #667eea; padding: 15px; margin: 20px 0; border-radius: 4px; }
    .info-box p { margin: 8px 0; }
    .info-box strong { color: #667eea; }
    .button-container { text-align: center; margin: 30px 0; }
    .button { display: inline-block; padding: 12px 30px; background: #667eea; color: white; text-decoration: none; border-radius: 5px; font-weight: bold; }
    .button:hover { background: #5568d3; }
    .footer { background: #f8f9fa; padding: 20px; text-align: center; color: #666; font-size: 12px; border-top: 1px solid #e0e0e0; }
    .performance-badge { display: inline-block; padding: 8px 16px; border-radius: 20px; font-size: 14px; font-weight: bold; margin-top: 10px; }
    .excellent { background: #d1fae5; color: #065f46; }
    .good { background: #dbeafe; color: #1e40af; }
    .fair { background: #fef3c7; color: #92400e; }
    .needs-improvement { background: #fee2e2; color: #991b1b; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>Assessment Results</h1>
    </div>
    <div class="content">
      <h2>Hello {{name}}!</h2>
      <p>Your assessment results for <strong>{{assignmentTitle}}</strong> are ready.</p>
      
      <div class="score-container">
        <div class="score-circle">
          <div class="score-value">{{score}}/{{maxScore}}</div>
          <div class="score-label">Your Score</div>
        </div>
      </div>

      <div class="info-box">
        <p><strong>Assessment:</strong> {{assignmentTitle}}</p>
        <p><strong>Score:</strong> {{score}} out of {{maxScore}} points</p>
        <p><strong>Percentage:</strong> {{percentage}}%</p>
      </div>

      <p style="text-align: center; margin: 30px 0;">
        <strong>Log in to your account</strong> to view detailed feedback, review your answers, and see suggestions for improvement.
      </p>

      <div class="button-container">
        <a href="#" class="button" style="pointer-events: none; opacity: 0.7;">View Detailed Results</a>
      </div>

      <p style="margin-top: 30px; color: #666; font-size: 14px; text-align: center;">
        Thank you for completing the assessment! We appreciate your time and effort.
      </p>
    </div>
    <div class="footer">
      <p>This is an automated message. Please do not reply to this email.</p>
      <p>If you have any questions about your results, please contact your administrator.</p>
    </div>
  </div>
</body>
</html>`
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
              <p className="text-xs text-muted-foreground mt-2">
                Variables supported: <strong>invite</strong> (name, inviteLink, loginLink, assessmentTitle, duration, description, expiresAt), 
                <strong>candidate_invite</strong> (name, inviteLink, invitedBy), 
                <strong>email_verification</strong> (name, verificationLink), 
                <strong>password_reset</strong> (resetLink), 
                <strong>results</strong> (name, assignmentTitle, score, maxScore, percentage).
              </p>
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


