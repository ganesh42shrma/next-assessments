'use client'

import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  answered: number
  total: number
  onConfirm: () => void
  isSubmitting: boolean
}

export default function SubmitDialog({ open, onOpenChange, answered, total, onConfirm, isSubmitting }: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Submit Assessment</DialogTitle>
          <DialogDescription>
            Are you sure you want to submit your assessment? This action cannot be undone.
            You have answered {answered} out of {total} questions.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={onConfirm} disabled={isSubmitting}>
            {isSubmitting ? 'Submitting...' : 'Submit Assessment'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}


