'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Alert, AlertDescription } from '@/components/ui/alert'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Loader2, CheckCircle2, AlertCircle, Bug, Lightbulb, Wrench, User, CreditCard, HelpCircle } from 'lucide-react'
import { toast } from 'sonner'

const TICKET_TYPES = [
  { value: 'bug', label: 'Bug Report', icon: Bug, description: 'Report a software bug or error' },
  { value: 'feature_request', label: 'Feature Request', icon: Lightbulb, description: 'Suggest a new feature or improvement' },
  { value: 'technical_issue', label: 'Technical Issue', icon: Wrench, description: 'Technical problem or system issue' },
  { value: 'account_issue', label: 'Account Issue', icon: User, description: 'Problems with your account or access' },
  { value: 'billing', label: 'Billing Inquiry', icon: CreditCard, description: 'Questions about billing or payments' },
  { value: 'other', label: 'Other', icon: HelpCircle, description: 'Other inquiries or support requests' },
] as const

const PRIORITY_OPTIONS = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
  { value: 'urgent', label: 'Urgent' },
] as const

interface RaiseTicketModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSuccess?: () => void
}

export default function RaiseTicketModal({ open, onOpenChange, onSuccess }: RaiseTicketModalProps) {
  const [title, setTitle] = useState('')
  const [type, setType] = useState<string>('')
  const [description, setDescription] = useState('')
  const [priority, setPriority] = useState<string>('medium')
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const selectedType = TICKET_TYPES.find(t => t.value === type)

  const resetForm = () => {
    setTitle('')
    setType('')
    setDescription('')
    setPriority('medium')
    setError(null)
    setSuccess(false)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)
    setSuccess(false)

    try {
      const res = await fetch('/api/tickets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          type,
          description,
          priority,
        }),
      })

      const data = await res.json()

      if (!res.ok) {
        throw new Error(data?.error || 'Failed to create ticket')
      }

      setSuccess(true)
      toast.success('Ticket created successfully')
      
      // Reset form
      resetForm()
      
      // Close modal after a short delay
      setTimeout(() => {
        setSuccess(false)
        onOpenChange(false)
        onSuccess?.()
      }, 1500)
    } catch (err: any) {
      setError(err.message || 'Failed to create ticket')
      toast.error(err.message || 'Failed to create ticket')
    } finally {
      setLoading(false)
    }
  }

  const handleOpenChange = (newOpen: boolean) => {
    if (!newOpen && !loading) {
      resetForm()
    }
    onOpenChange(newOpen)
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Raise a Ticket</DialogTitle>
          <DialogDescription>
            Submit a support ticket for assistance with platform issues, feature requests, or other inquiries.
          </DialogDescription>
        </DialogHeader>

        {success && (
          <Alert className="bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800">
            <CheckCircle2 className="h-4 w-4 text-green-600 dark:text-green-400" />
            <AlertDescription className="text-green-800 dark:text-green-200">
              Your ticket has been created successfully. Our team will review it and get back to you soon.
            </AlertDescription>
          </Alert>
        )}

        {error && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="modal-title">Title</Label>
            <Input
              id="modal-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Brief summary of your issue or request"
              required
              maxLength={200}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="modal-type">Ticket Type</Label>
            <Select value={type} onValueChange={setType} required>
              <SelectTrigger id="modal-type" className="w-full">
                <SelectValue placeholder="Select ticket type" />
              </SelectTrigger>
              <SelectContent>
                {TICKET_TYPES.map((ticketType) => {
                  const Icon = ticketType.icon
                  return (
                    <SelectItem key={ticketType.value} value={ticketType.value}>
                      <div className="flex items-center gap-2">
                        <Icon className="h-4 w-4 shrink-0" />
                        <span className="font-medium">{ticketType.label}</span>
                      </div>
                    </SelectItem>
                  )
                })}
              </SelectContent>
            </Select>
            {selectedType && (
              <p className="text-xs text-muted-foreground flex items-center gap-1">
                <selectedType.icon className="h-3 w-3" />
                {selectedType.description}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="modal-description">Description</Label>
            <Textarea
              id="modal-description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Please provide detailed information about your issue or request..."
              required
              rows={6}
              maxLength={5000}
            />
            <p className="text-xs text-muted-foreground">
              {description.length}/5000 characters
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="modal-priority">Priority</Label>
            <Select value={priority} onValueChange={setPriority}>
              <SelectTrigger id="modal-priority" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {PRIORITY_OPTIONS.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => handleOpenChange(false)}
              disabled={loading}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={loading || !title || !type || !description}>
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Submitting...
                </>
              ) : (
                'Submit Ticket'
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

