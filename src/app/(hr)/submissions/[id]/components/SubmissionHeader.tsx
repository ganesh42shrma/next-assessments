'use client'

import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { ArrowLeft, Download, Mail } from 'lucide-react'
import type { SubmissionData } from '../hooks/useSubmissionDetail'

interface Props {
  submission: SubmissionData
  formatDate: (date: string) => string
  onDownloadPDF: () => void
  onSendEmail: () => void
}

export default function SubmissionHeader({ submission, formatDate, onDownloadPDF, onSendEmail }: Props) {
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
    </div>
  )
}


