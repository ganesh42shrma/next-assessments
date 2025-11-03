'use client'

import { useCallback, useEffect, useState } from 'react'
import { useSession } from 'next-auth/react'
import { useParams, useRouter } from 'next/navigation'

export interface Candidate { _id: string; name: string; email: string; role: string; createdAt: string }
export interface Question { _id: string; prompt: string; type: string; maxScore: number; options?: string[]; answerKey?: string }
export interface Assignment { _id: string; title: string; duration: number; questions: Question[] }
export interface AIFeedback { correctness: 'Correct' | 'Partially Correct' | 'Incorrect'; score: number; rationale: string; suggestions: string[]; flaggedIssues: string[] }
export interface QuestionResponse { questionId: string; answer: string; aiFeedback: AIFeedback; score: number; question: Question }
export interface Submission { _id: string; assignment: Assignment; responses: QuestionResponse[]; totalScore: number; maxTotalScore: number; submittedAt: string; startedAt: string; feedbackGenerated: boolean }
export interface CandidateStats { totalSubmissions: number; averageScore: number; maxScore: number; minScore: number; submittedCount: number; questionTypeBreakdown: Record<string, number>; recentActivity: string[] }

export function useCandidateProfile() {
  const { status } = useSession()
  const router = useRouter()
  const params = useParams()
  const candidateId = params.id as string

  const [candidate, setCandidate] = useState<Candidate | null>(null)
  const [submissions, setSubmissions] = useState<Submission[]>([])
  const [stats, setStats] = useState<CandidateStats | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchCandidateData = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)
      let candidateRes = await fetch(`/api/users/${candidateId}`)
      if (!candidateRes.ok) candidateRes = await fetch(`/api/users?id=${candidateId}`)
      if (!candidateRes.ok) throw new Error('Failed to fetch candidate')
      const candidateData = await candidateRes.json()
      setCandidate(candidateData.user)

      const submissionsRes = await fetch(`/api/hr/submissions?userId=${candidateId}&limit=100`)
      if (!submissionsRes.ok) throw new Error('Failed to fetch submissions')
      const submissionsData = await submissionsRes.json()
      setSubmissions(submissionsData.submissions)

      const questionTypeCount: Record<string, number> = {}
      const scores: number[] = []
      let totalSubmissions = 0
      let submittedCount = 0
      submissionsData.submissions.forEach((s: Submission) => {
        totalSubmissions++
        if (s.submittedAt) submittedCount++
        scores.push(s.totalScore)
        s.responses.forEach((r: any) => {
          const qMeta = r.question || r.questionId
          const type = qMeta?.type || 'unknown'
          questionTypeCount[type] = (questionTypeCount[type] || 0) + 1
        })
      })
      const averageScore = scores.length > 0 ? scores.reduce((a, b) => a + b, 0) / scores.length : 0
      const maxScore = Math.max(...scores, 0)
      const minScore = Math.min(...scores, 0)
      setStats({
        totalSubmissions,
        averageScore: Math.round(averageScore * 100) / 100,
        maxScore,
        minScore,
        submittedCount,
        questionTypeBreakdown: questionTypeCount,
        recentActivity: submissionsData.submissions.slice(0, 5).map((s: Submission) => `Submitted ${s.assignment.title} on ${new Date(s.submittedAt || s.startedAt).toLocaleDateString()}`),
      })
    } catch (err) {
      // eslint-disable-next-line no-console
      console.error('Error fetching candidate data:', err)
      setError('Failed to load candidate data')
    } finally {
      setLoading(false)
    }
  }, [candidateId])

  useEffect(() => {
    if (status === 'authenticated' && candidateId) fetchCandidateData()
  }, [status, candidateId, fetchCandidateData])

  return { status, router, candidate, submissions, stats, loading, error }
}

export function getQuestionTypeIcon(type: string) {
  return null
}

export function getCorrectnessBadge(correctness: string) {
  switch (correctness) {
    case 'Correct': return 'hr-badge-success'
    case 'Partially Correct': return 'hr-badge-warning'
    case 'Incorrect': return 'hr-badge-danger'
    default: return 'hr-badge-secondary'
  }
}


