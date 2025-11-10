'use client'

import { useEffect, useState, useCallback } from 'react'
import { useParams } from 'next/navigation'
import { useSession } from 'next-auth/react'

export interface SubmissionData {
  _id: string
  totalScore: number
  maxTotalScore: number
  submittedAt: string
  startedAt: string
  proctoringViolations?: number
  violationDetails?: Array<{
    type: string
    timestamp: Date
    details?: any
  }>
  submissionReason?: string
  timeRemaining?: number
  user: {
    _id: string
    name: string
    email: string
  }
  assignment: {
    _id: string
    title: string
    duration: number
  }
  responses: Array<{
    questionId: string
    answer: string
    score: number
    aiInput?: { model?: string; prompt?: string }
    aiFeedback?: any
    judge0Result?: any
  }>
  resultsPublished?: boolean
  resultsPublishedAt?: string
  overallFeedback?: {
    userFeedback?: string
    hrSummary?: string
    strengths?: string[]
    weaknesses?: string[]
    recommendations?: string[]
    overallScore?: number
  }
}

export interface Question {
  _id: string
  prompt: string
  type: string
  maxScore: number
  language?: string
}

export function useSubmissionDetail() {
  const params = useParams()
  const { data: session, status } = useSession()
  const [submission, setSubmission] = useState<SubmissionData | null>(null)
  const [questions, setQuestions] = useState<Question[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const submissionId = params.id as string

  const fetchSubmission = useCallback(async () => {
    try {
      const response = await fetch(`/api/submissions/${submissionId}`)
      if (!response.ok) throw new Error('Failed to fetch submission')
      const data = await response.json()
      
      // Debug logging for AI feedback
      console.log('📊 Submission data received:', {
        totalResponses: data.submission?.responses?.length || 0,
        responsesWithAiFeedback: data.submission?.responses?.filter((r: any) => r.aiFeedback).length || 0,
        responsesWithInsights: data.submission?.responses?.filter((r: any) => r.aiFeedback?.insights).length || 0,
        responseDetails: data.submission?.responses?.map((r: any) => ({
          questionId: r.questionId,
          hasAiFeedback: !!r.aiFeedback,
          hasInsights: !!r.aiFeedback?.insights,
          aiFeedbackStructure: r.aiFeedback ? {
            hasCorrectness: !!r.aiFeedback.correctness,
            hasRationale: !!r.aiFeedback.rationale,
            hasSuggestions: !!r.aiFeedback.suggestions,
            hasInsights: !!r.aiFeedback.insights,
          } : null,
        })),
      })
      
      setSubmission(data.submission)
      setQuestions(data.questions)
    } catch (err) {
      setError('Failed to load submission details')
       
      console.error('Error fetching submission:', err)
    } finally {
      setLoading(false)
    }
  }, [submissionId])

  useEffect(() => {
    if (status === 'authenticated' && submissionId) {
      fetchSubmission()
    }
  }, [status, submissionId, fetchSubmission])

  const downloadPDF = useCallback(async () => {
    try {
      const response = await fetch(`/api/hr/submissions/${submissionId}/pdf`)
      if (!response.ok) throw new Error('Failed to generate PDF')
      const blob = await response.blob()
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `assessment-report-${submissionId}.pdf`
      document.body.appendChild(a)
      a.click()
      window.URL.revokeObjectURL(url)
      document.body.removeChild(a)
    } catch (err) {
       
      alert('Failed to download PDF')
       
      console.error('Error downloading PDF:', err)
    }
  }, [submissionId])

  const sendEmail = useCallback(async () => {
    try {
      const response = await fetch(`/api/hr/submissions/${submissionId}/send-email`, { method: 'POST' })
      if (!response.ok) throw new Error('Failed to send email')
       
      alert('Results email sent successfully')
    } catch (err) {
       
      alert('Failed to send email')
       
      console.error('Error sending email:', err)
    }
  }, [submissionId])

  const togglePublishResults = useCallback(async () => {
    if (!submission) return
    
    try {
      const newPublishedState = !submission.resultsPublished
      const response = await fetch(`/api/submissions/${submissionId}/publish`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ published: newPublishedState }),
      })
      
      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error || 'Failed to update publication status')
      }
      
      const data = await response.json()
      console.log('Publish response:', data)
      
      // Update state with the response data
      setSubmission((prev) => prev ? { 
        ...prev, 
        resultsPublished: data.submission?.resultsPublished ?? newPublishedState, 
        resultsPublishedAt: data.submission?.resultsPublishedAt || undefined 
      } : null)
      
      // Refetch submission to ensure we have the latest data
      await fetchSubmission()
      
      alert(data.message || (newPublishedState ? 'Results published successfully' : 'Results unpublished successfully'))
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to update publication status')
      console.error('Error toggling publish status:', err)
    }
  }, [submission, submissionId, fetchSubmission])

  const formatDate = useCallback((dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  }, [])

  const getScoreColor = useCallback((score: number, maxScore: number) => {
    const percentage = (score / maxScore) * 100
    if (percentage >= 80) return 'text-green-600'
    if (percentage >= 60) return 'text-[var(--warning)]'
    return 'text-red-600'
  }, [])

  const getScoreIconTag = useCallback((score: number, maxScore: number) => {
    const percentage = (score / maxScore) * 100
    if (percentage >= 80) return 'success'
    if (percentage >= 60) return 'warning'
    return 'danger'
  }, [])

  return {
    status,
    submission,
    questions,
    loading,
    error,
    downloadPDF,
    sendEmail,
    togglePublishResults,
    formatDate,
    getScoreColor,
    getScoreIconTag,
  }
}


