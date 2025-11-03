'use client'

import { Button } from '@/components/ui/button'
import { Clock, FileText } from 'lucide-react'
import Link from 'next/link'

interface Props {
  title: string
  submittedAt: string
  numQuestions: number
}

export default function Header({ title, submittedAt, numQuestions }: Props) {
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit'
    })
  }
  return (
    <div className="mb-8">
      <div className="flex justify-between items-start mb-4">
        <div>
          <h1 className="text-3xl font-bold">{title}</h1>
          <p className="text-gray-600">Assessment Results</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" asChild>
            <Link href="/user/dashboard">Back to Dashboard</Link>
          </Button>
        </div>
      </div>
      <div className="flex items-center gap-4 text-sm text-gray-600">
        <div className="flex items-center gap-1">
          <Clock className="w-4 h-4" />
          <span>Submitted: {formatDate(submittedAt)}</span>
        </div>
        <div className="flex items-center gap-1">
          <FileText className="w-4 h-4" />
          <span>{numQuestions} questions</span>
        </div>
      </div>
    </div>
  )
}


