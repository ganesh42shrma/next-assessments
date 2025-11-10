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
  const [isGrading, setIsGrading] = useState(false)

  const submissionId = params.submissionId as string

  const fetchSubmission = async () => {
        try {
          const response = await fetch(`/api/submissions/${submissionId}`)
          if (!response.ok) throw new Error('Failed to fetch submission')
          const data = await response.json()
          setSubmission(data.submission)
          setQuestions(data.questions)
      
      // Check if grading is complete by looking for feedbackGenerated or totalScore > 0
      // If submission has responses but all scores are 0 and no feedback, it's still grading
      const hasScores = data.submission.responses?.some((r: any) => {
        // Check if we have correctness (which means score was calculated)
        return r.correctness || (typeof r.score === 'number' && r.score > 0)
      })
      const hasFeedback = data.submission.feedbackGenerated || data.submission.overallFeedback
      
      // If submitted but no scores/feedback yet, grading is in progress
      if (data.submission.submittedAt && !hasScores && !hasFeedback) {
        setIsGrading(true)
        return false // Indicate we need to poll
      } else {
        setIsGrading(false)
        return true // Grading complete
      }
        } catch (err) {
          console.error('Error fetching submission:', err)
          setError('Failed to load results')
      setIsGrading(false)
      return true // Stop polling on error
    }
  }

  useEffect(() => {
    if (status === 'authenticated' && submissionId) {
      let pollInterval: NodeJS.Timeout | null = null
      let pollCount = 0
      const maxPolls = 60 // Poll for up to 60 times (5 minutes at 5s intervals)
      
      ;(async () => {
        const isComplete = await fetchSubmission()
        
        if (!isComplete && pollCount < maxPolls) {
          // Poll every 5 seconds until grading is complete
          pollInterval = setInterval(async () => {
            pollCount++
            const complete = await fetchSubmission()
            if (complete || pollCount >= maxPolls) {
              if (pollInterval) clearInterval(pollInterval)
              setLoading(false)
              if (pollCount >= maxPolls) {
                setIsGrading(false)
                setError('Grading is taking longer than expected. Please refresh the page.')
              }
            }
          }, 5000) // Poll every 5 seconds
        } else {
          setLoading(false)
        }
      })()
      
      return () => {
        if (pollInterval) clearInterval(pollInterval)
      }
    }
  }, [status, submissionId])

  return { status, submission, questions, loading, error, isGrading }
}


