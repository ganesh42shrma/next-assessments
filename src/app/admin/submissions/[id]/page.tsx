'use client'

import { useEffect, useState, useCallback } from 'react'
import { useParams } from 'next/navigation'
import { useSession } from 'next-auth/react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { ArrowLeft, Download, Mail, Loader2 } from 'lucide-react'

export interface SubmissionData {
  _id: string
  totalScore: number
  maxTotalScore: number
  submittedAt: string
  startedAt: string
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

export default function AdminSubmissionDetailPage() {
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
      const response = await fetch(`/api/admin/submissions/${submissionId}/pdf`)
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
      const response = await fetch(`/api/admin/submissions/${submissionId}/send-email`, { method: 'POST' })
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
    if (percentage >= 60) return 'text-yellow-600'
    return 'text-red-600'
  }, [])

  if (status === 'loading' || loading) {
    return (
      <div className="container mx-auto p-6">
        <div className="flex items-center justify-center h-64">
          <Loader2 className="w-6 h-6 animate-spin mr-2" />
          <div className="text-lg">Loading submission details...</div>
        </div>
      </div>
    )
  }

  if (status === 'unauthenticated') {
    return (
      <div className="container mx-auto p-6">
        <div className="text-center">
          <h1 className="text-2xl font-bold mb-4">Please log in to view submission details</h1>
          <Link href="/login">
            <Button>Login</Button>
          </Link>
        </div>
      </div>
    )
  }

  if (error || !submission) {
    return (
      <div className="container mx-auto p-6">
        <div className="text-center">
          <h1 className="text-2xl font-bold mb-4">Submission not found</h1>
          <p className="text-muted-foreground mb-4">{error || 'The requested submission could not be found.'}</p>
          <Link href="/admin/submissions">
            <Button>Back to Submissions</Button>
          </Link>
        </div>
      </div>
    )
  }

  const questionMap = new Map(questions.map(q => [q._id, q]))

  return (
    <div className="container mx-auto p-6">
      {/* Header */}
      <div className="mb-6">
        <div className="flex items-start justify-between mb-4 gap-4">
          <div className="flex-1">
            <h1 className="text-3xl font-bold">{submission.assignment.title}</h1>
            <p className="text-muted-foreground">Submission Details</p>
          </div>
          <div className="flex flex-col items-end gap-2">
            <Button asChild className="bg-[#1D1D1F] text-white hover:bg-[#111111]">
              <Link href="/admin/submissions">
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back to Submissions
              </Link>
            </Button>
            <div className="flex gap-2">
              <Button 
                onClick={downloadPDF}
                className="bg-[#FFEC00] text-black hover:bg-[#E5D100]"
              >
                <Download className="w-4 h-4 mr-2" />
                Download PDF
              </Button>
              <Button 
                onClick={sendEmail}
                className="bg-[#FFEC00] text-black hover:bg-[#E5D100]"
              >
                <Mail className="w-4 h-4 mr-2" />
                Send Email
              </Button>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm text-muted-foreground">
          <div>
            <span className="font-medium text-foreground">Candidate:</span> {submission.user.name}
          </div>
          <div>
            <span className="font-medium text-foreground">Email:</span> {submission.user.email}
          </div>
          <div>
            <span className="font-medium text-foreground">Submitted:</span> {formatDate(submission.submittedAt)}
          </div>
        </div>
      </div>

      {/* Overall Score */}
      <Card className="mb-6">
        <CardHeader>
          <CardTitle>Overall Performance</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center">
            <div className={`text-4xl font-bold mb-2 ${getScoreColor(submission.totalScore, submission.maxTotalScore)}`}>
              {submission.totalScore}/{submission.maxTotalScore}
            </div>
            <div className="text-muted-foreground">
              {submission.maxTotalScore > 0
                ? Math.round((submission.totalScore / submission.maxTotalScore) * 100)
                : 0}%
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Question Breakdown */}
      <Card>
        <CardHeader>
          <CardTitle>Question Breakdown</CardTitle>
          <CardDescription>Detailed responses and scores for each question</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-6">
            {submission.responses.map((response, index) => {
              const question = questionMap.get(response.questionId)
              if (!question) return null

              return (
                <div key={index} className="border rounded-lg p-4">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex-1">
                      <h3 className="font-semibold text-lg mb-2">Question {index + 1}</h3>
                      <p className="text-muted-foreground mb-4">{question.prompt}</p>
                    </div>
                    <div className="ml-4 text-right">
                      <div className={`text-2xl font-bold ${getScoreColor(response.score, question.maxScore)}`}>
                        {response.score}/{question.maxScore}
                      </div>
                      <Badge variant="secondary" className="mt-1">
                        {question.type}
                      </Badge>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <div>
                      <h4 className="font-medium mb-1">Answer:</h4>
                      <div className="bg-muted p-3 rounded-md">
                        <pre className="whitespace-pre-wrap text-sm">{response.answer || 'No answer provided'}</pre>
                      </div>
                    </div>

                    {response.aiFeedback && (
                      <div>
                        <h4 className="font-medium mb-1">AI Feedback:</h4>
                        <div className="bg-muted p-3 rounded-md">
                          <div className="space-y-2 text-sm">
                            <div>
                              <span className="font-medium">Correctness: </span>
                              <Badge variant={response.aiFeedback.correctness === 'Correct' ? 'default' : 'secondary'}>
                                {response.aiFeedback.correctness}
                              </Badge>
                            </div>
                            {response.aiFeedback.rationale && (
                              <div>
                                <span className="font-medium">Rationale: </span>
                                <p>{response.aiFeedback.rationale}</p>
                              </div>
                            )}
                            {response.aiFeedback.suggestions && response.aiFeedback.suggestions.length > 0 && (
                              <div>
                                <span className="font-medium">Suggestions: </span>
                                <ul className="list-disc list-inside mt-1">
                                  {response.aiFeedback.suggestions.map((s: string, i: number) => (
                                    <li key={i}>{s}</li>
                                  ))}
                                </ul>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

