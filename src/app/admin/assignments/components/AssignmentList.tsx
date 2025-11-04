'use client'

import * as React from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Edit, Trash2, Play, Users, Clock, FileText, Eye } from 'lucide-react'
import { ConfirmDialog } from '@/components/ui/confirm-dialog'
import AssignmentViewDialog from './AssignmentViewDialog'

interface Props {
  assignments: any[]
  fetching: boolean
  getStatusColor: (status: string) => string
  formatDuration: (minutes: number) => string
  onActivate: (id: string) => void
  onEdit: (a: any) => void
  onDelete: (id: string) => void
  emptyMessage?: string
}

export default function AssignmentList({ assignments, fetching, getStatusColor, formatDuration, onActivate, onEdit, onDelete, emptyMessage }: Props) {
  const [confirmOpenId, setConfirmOpenId] = React.useState<string | null>(null)
  const [activateOpenId, setActivateOpenId] = React.useState<string | null>(null)
  const [viewOpenId, setViewOpenId] = React.useState<string | null>(null)
  if (!fetching && assignments.length === 0) {
    return (
      <div className="rounded-md border hr-border bg-muted/40 p-6 text-center">
        <p className="hr-text-secondary">{emptyMessage || 'No assignments found.'}</p>
      </div>
    )
  }
  return (
    <div className="grid gap-4">
      {assignments.map((assignment) => (
        <Card key={assignment._id} className="hr-card h-full">
          <CardHeader className="hr-card-header">
            <div className="flex justify-between items-start">
              <div className="flex-1">
                <CardTitle className="text-lg hr-text-primary">{assignment.title}</CardTitle>
                <CardDescription className="mt-2 hr-text-secondary">
                  <div className="flex items-center gap-4">
                    <Badge className={getStatusColor(assignment.status)}>
                      {assignment.status.toUpperCase()}
                    </Badge>
                    <div className="flex items-center gap-1 text-sm hr-text-secondary">
                      <Clock className="w-4 h-4" />
                      {formatDuration(assignment.duration)}
                    </div>
                    <div className="flex items-center gap-1 text-sm hr-text-secondary">
                      <FileText className="w-4 h-4" />
                      {assignment.questions.length} questions
                    </div>
                    <div className="flex items-center gap-1 text-sm hr-text-secondary">
                      <Users className="w-4 h-4" />
                      {assignment.assignedTo.length} users
                    </div>
                  </div>
                </CardDescription>
              </div>
              <div className="flex gap-2">
                <Button size="sm" style={{ background: 'var(--black)', color: 'var(--black-foreground)' }} disabled={fetching} onClick={() => setViewOpenId(assignment._id)}>
                  <Eye className="w-4 h-4 text-white" />
                </Button>
                {assignment.status === 'draft' && (
                  <Button className="hr-btn-secondary" size="sm" disabled={fetching} onClick={() => setActivateOpenId(assignment._id)}>
                    <Play className="w-4 h-4 text-white" />
                    Activate
                  </Button>
                )}
                <Button size="sm" style={{ background: 'var(--black)', color: 'var(--black-foreground)' }} disabled={fetching} onClick={() => onEdit(assignment)}>
                  <Edit className="w-4 h-4 text-white" />
                </Button>
                <Button size="sm" style={{ background: 'var(--black)', color: 'var(--black-foreground)' }} disabled={fetching} onClick={() => setConfirmOpenId(assignment._id)}>
                  <Trash2 className="w-4 h-4 text-white" />
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent className="hr-text-secondary">
            {assignment.description && (
              <p className="text-sm hr-text-secondary mb-3 line-clamp-2">{assignment.description}</p>
            )}

            <div className="grid grid-cols-1 gap-4">
              <div>
                <h4 className="font-medium text-sm mb-2 hr-text-primary">Assigned To</h4>
                <div className="space-y-1">
                  {assignment.assignedTo.slice(0, 3).map((user: any, index: number) => (
                    <div key={index} className="text-sm hr-text-secondary">
                      {user.name} ({user.email})
                    </div>
                  ))}
                  {assignment.assignedTo.length > 3 && (
                    <div className="text-sm hr-text-muted">
                      +{assignment.assignedTo.length - 3} more users
                    </div>
                  )}
                </div>
              </div>
            </div>

            {assignment.emailsSent && assignment.emailsSent.length > 0 && (
              <div className="mt-3 pt-3 border-t hr-border">
                <div className="text-sm hr-text-secondary">
                  <span className="font-medium">Emails sent:</span> {assignment.emailsSent.length} / {assignment.assignedTo.length}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      ))}
      <ConfirmDialog
        open={!!confirmOpenId}
        onOpenChange={(open) => !open && setConfirmOpenId(null)}
        title="Delete assignment?"
        description={(
          <div className="space-y-2">
            <p>This action cannot be undone.</p>
            <p>The assignment and all related submissions will be permanently deleted.</p>
          </div>
        )}
        confirmText="Delete"
        confirmVariant="destructive"
        loadingText="Deleting..."
        onConfirm={async () => {
          if (confirmOpenId) {
            await onDelete(confirmOpenId)
          }
        }}
      />

      <ConfirmDialog
        open={!!activateOpenId}
        onOpenChange={(open) => !open && setActivateOpenId(null)}
        title="Activate assignment?"
        description={(
          <div className="space-y-2">
            <p>Are you sure you want to activate this assignment?</p>
            <p>This will send invitation emails to all assigned users.</p>
          </div>
        )}
        confirmText="Activate"
        confirmVariant="default"
        loadingText="Activating..."
        onConfirm={async () => {
          if (activateOpenId) {
            await onActivate(activateOpenId)
            setActivateOpenId(null)
          }
        }}
      />

      {viewOpenId && (
        <AssignmentViewDialog
          open={!!viewOpenId}
          onOpenChange={(open) => !open && setViewOpenId(null)}
          assignment={assignments.find(a => a._id === viewOpenId)}
          formatDuration={formatDuration}
        />
      )}
    </div>
  )
}


