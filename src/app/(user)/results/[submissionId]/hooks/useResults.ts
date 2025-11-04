'use client'

import { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import { useSession } from 'next-auth/react'

export interface SubmissionData {
  _id: string
  totalScore: number
  maxTotalScore: number
  submittedAt: string
  startedAt?: string
  proctoringViolations?: number
  submissionReason?: string
  timeRemaining?: number
  assignment: {
    _id: string
    title: string
    duration: number
  }
  responses: Array<{
    questionId: string
    answer: string
    score: number
    aiFeedback?: any
    judge0Result?: any
  }>
  overallFeedback?: {
    userFeedback?: string
    strengths?: string[]
    weaknesses?: string[]
    recommendations?: string[]
  }
}

export function useResults() {
  const params = useParams()
  const { data: session, status } = useSession()
  const [submission, setSubmission] = useState<SubmissionData | null>(null)
  const [questions, setQuestions] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const submissionId = params.submissionId as string

  useEffect(() => {
    if (status === 'authenticated' && submissionId) {
      ;(async () => {
        try {
          const response = await fetch(`/api/submissions/${submissionId}`)
          if (!response.ok) throw new Error('Failed to fetch submission')
          const data = await response.json()
          setSubmission(data.submission)
          setQuestions(data.questions)
        } catch (err) {
           
          console.error('Error fetching submission:', err)
          setError('Failed to load results')
        } finally {
          setLoading(false)
        }
      })()
    }
  }, [status, submissionId])

  return { status, submission, questions, loading, error }
}


