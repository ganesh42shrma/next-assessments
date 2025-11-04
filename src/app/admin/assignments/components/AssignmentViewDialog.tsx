'use client'

import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Badge } from '@/components/ui/badge'

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  assignment: any
  formatDuration: (minutes: number) => string
}

export default function AssignmentViewDialog({ open, onOpenChange, assignment, formatDuration }: Props) {
  if (!assignment) return null
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl w-[95vw] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Assignment Details</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div>
            <h3 className="font-medium mb-1">Title</h3>
            <p className="text-sm text-muted-foreground">{assignment.title}</p>
          </div>

          {assignment.description && (
            <div>
              <h3 className="font-medium mb-1">Description</h3>
              <p className="text-sm text-muted-foreground whitespace-pre-wrap">{assignment.description}</p>
            </div>
          )}

          <div className="flex flex-wrap gap-2 text-sm">
            <Badge variant="outline">{assignment.status?.toUpperCase()}</Badge>
            <span className="text-muted-foreground">Duration: {formatDuration(assignment.duration)}</span>
            <span className="text-muted-foreground">Questions: {assignment.questions?.length || 0}</span>
            <span className="text-muted-foreground">Assigned: {assignment.assignedTo?.length || 0}</span>
          </div>

          <div>
            <h3 className="font-medium mb-2">Questions</h3>
            <ul className="space-y-2">
              {(assignment.questions || []).map((q: any, idx: number) => (
                <li key={idx} className="text-sm text-muted-foreground">
                  {idx + 1}. {q?.title || q?.prompt?.slice(0, 120) || 'Untitled question'}
                </li>
              ))}
              {(!assignment.questions || assignment.questions.length === 0) && (
                <li className="text-sm text-muted-foreground">No questions in this assignment.</li>
              )}
            </ul>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}


