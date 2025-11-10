'use client'

import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { ArrowLeft, Download, Mail, Eye, EyeOff } from 'lucide-react'
import type { SubmissionData } from '../hooks/useSubmissionDetail'

interface Props {
  submission: SubmissionData
  formatDate: (date: string) => string
  onDownloadPDF: () => void
  onSendEmail: () => void
  onTogglePublish: () => void
}

export default function SubmissionHeader({ submission, formatDate, onDownloadPDF, onSendEmail, onTogglePublish }: Props) {
  return (
    <div className="hr-header rounded-lg p-6 mb-8 shadow-sm">
      <div className="flex items-start justify-between mb-4 gap-4">
        <div className="flex-1">
          <h1 className="text-3xl font-bold hr-text-primary">{submission.assignment.title}</h1>
          <p className="hr-text-secondary">Submission Details</p>
        </div>
        <div className="flex flex-col items-end gap-2">
          <Button className="hr-btn-secondary" asChild>
            <Link href="/hr/dashboard">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Dashboard
            </Link>
          </Button>
          <div className="flex gap-2">
            <Button 
              className={submission.resultsPublished 
                ? "bg-red-600 text-white hover:bg-red-700" 
                : "bg-green-600 text-white hover:bg-green-700"
              }
              onClick={onTogglePublish}
              disabled={!submission.submittedAt}
            >
              {submission.resultsPublished ? (
                <>
                  <EyeOff className="w-4 h-4 mr-2" />
                  Unpublish Results
                </>
              ) : (
                <>
                  <Eye className="w-4 h-4 mr-2" />
                  Publish Results
                </>
              )}
            </Button>
            <Button className="hr-btn-secondary" onClick={onDownloadPDF}>
              <Download className="w-4 h-4 mr-2" />
              Download PDF
            </Button>
            <Button className="hr-btn-secondary" onClick={onSendEmail}>
              <Mail className="w-4 h-4 mr-2" />
              Send Email
            </Button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm hr-text-secondary">
        <div>
          <span className="font-medium hr-text-primary">Candidate:</span> {submission.user.name}
        </div>
        <div>
          <span className="font-medium hr-text-primary">Email:</span> {submission.user.email}
        </div>
        <div>
          <span className="font-medium hr-text-primary">Submitted:</span> {formatDate(submission.submittedAt)}
        </div>
      </div>
      
      {/* Results Publication Status */}
      {submission.submittedAt && (
        <div className="mt-4 p-3 rounded-md border bg-white/50">
          <div className="flex items-center justify-between">
            <div>
              <span className="font-medium hr-text-primary">Results Status: </span>
              <Badge variant={submission.resultsPublished ? 'default' : 'secondary'}>
                {submission.resultsPublished ? 'Published' : 'Not Published'}
              </Badge>
              {submission.resultsPublishedAt && (
                <span className="text-xs hr-text-secondary ml-2">
                  Published on {formatDate(submission.resultsPublishedAt)}
                </span>
              )}
            </div>
          </div>
          <p className="text-xs hr-text-secondary mt-1">
            {submission.resultsPublished 
              ? 'Results are visible to the participant' 
              : 'Results are hidden from the participant until published'}
          </p>
        </div>
      )}
    </div>
  )
}


