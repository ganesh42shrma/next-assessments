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
    formatDate,
    getScoreColor,
    getScoreIconTag,
  }
}


