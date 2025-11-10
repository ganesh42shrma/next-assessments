'use client'

import { useEffect, useState, useCallback } from 'react'
import { useParams } from 'next/navigation'
import { useSession } from 'next-auth/react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { ArrowLeft, Download, Mail, Loader2, AlertTriangle, XCircle, Clock, Timer, Eye, EyeOff } from 'lucide-react'
import { toast } from 'sonner'
import SubmissionCharts from './components/SubmissionCharts'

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
      console.log('Fetched submission data:', {
        resultsPublished: data.submission?.resultsPublished,
        resultsPublishedAt: data.submission?.resultsPublishedAt,
        hasResultsPublished: 'resultsPublished' in (data.submission || {}),
        allKeys: Object.keys(data.submission || {}),
      })
      // Ensure resultsPublished is set (default to false if not present)
      const submissionData = {
        ...data.submission,
        resultsPublished: data.submission?.resultsPublished ?? false,
        resultsPublishedAt: data.submission?.resultsPublishedAt || undefined,
      }
      setSubmission(submissionData)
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
      
      // Refetch submission first to get the latest data from the server
      await fetchSubmission()
      
      // Then update state with the response data as a fallback (in case refetch didn't include it)
      setSubmission((prev) => {
        if (!prev) return null
        const updated = {
          ...prev,
          resultsPublished: data.submission?.resultsPublished ?? newPublishedState,
          resultsPublishedAt: data.submission?.resultsPublishedAt || undefined,
        }
        console.log('Updated submission state:', {
          resultsPublished: updated.resultsPublished,
          resultsPublishedAt: updated.resultsPublishedAt,
        })
        return updated
      })
      
      toast.success(data.message || (newPublishedState ? 'Results published successfully' : 'Results unpublished successfully'))
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to update publication status')
      console.error('Error toggling publish status:', err)
    }
  }, [submission, submissionId, fetchSubmission])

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
  
  const formatTimeRemaining = (secs: number) => {
    const hours = Math.floor(secs / 3600)
    const mins = Math.floor((secs % 3600) / 60)
    const sec = secs % 60
    if (hours > 0) return `${hours}h ${mins}m ${sec}s`
    if (mins > 0) return `${mins}m ${sec}s`
    return `${sec}s`
  }
  
  const getSubmissionReasonBadge = (reason: string) => {
    switch (reason) {
      case 'max_violations':
        return <Badge variant="destructive" className="text-xs">Max Violations</Badge>
      case 'time_expired':
        return <Badge variant="secondary" className="text-xs">Time Expired</Badge>
      case 'manual':
        return <Badge variant="outline" className="text-xs">Manual</Badge>
      default:
        return <Badge variant="default" className="text-xs">Completed</Badge>
    }
  }
  
  const getSubmissionReasonText = (reason: string) => {
    switch (reason) {
      case 'max_violations':
        return 'Assessment ended due to maximum proctoring violations'
      case 'time_expired':
        return 'Assessment ended due to time expiration'
      case 'manual':
        return 'Assessment manually ended'
      default:
        return null
    }
  }
  
  const timeMs = new Date(submission.submittedAt).getTime() - new Date(submission.startedAt).getTime()
  const timeTakenMinutes = Math.floor(timeMs / 60000)
  const timeTakenSeconds = Math.floor((timeMs % 60000) / 1000)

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
                onClick={togglePublishResults}
                className={submission?.resultsPublished 
                  ? "bg-red-600 text-white hover:bg-red-700" 
                  : "bg-green-600 text-white hover:bg-green-700"
                }
                disabled={!submission?.submittedAt}
              >
                {submission?.resultsPublished ? (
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
        
        {/* Results Publication Status */}
        {submission.submittedAt && (
          <div className="mt-4 p-3 rounded-md border bg-muted/50">
            <div className="flex items-center justify-between">
              <div>
                <span className="font-medium text-foreground">Results Status: </span>
                <Badge variant={submission.resultsPublished ? 'default' : 'secondary'}>
                  {submission.resultsPublished ? 'Published' : 'Not Published'}
                </Badge>
                {submission.resultsPublishedAt && (
                  <span className="text-xs text-muted-foreground ml-2">
                    Published on {formatDate(submission.resultsPublishedAt)}
                  </span>
                )}
              </div>
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              {submission.resultsPublished 
                ? 'Results are visible to the participant' 
                : 'Results are hidden from the participant until published'}
            </p>
          </div>
        )}
      </div>

      {/* Violation Alerts */}
      {submission.submissionReason && submission.submissionReason !== 'completed' && (
        <Alert variant="destructive" className="mb-6">
          <XCircle className="h-4 w-4" />
          <AlertDescription className="font-semibold">
            {getSubmissionReasonText(submission.submissionReason)}
          </AlertDescription>
        </Alert>
      )}
      
      {submission.proctoringViolations && submission.proctoringViolations > 0 && (
        <Alert className="mb-6 border-orange-500 bg-orange-50">
          <AlertTriangle className="h-4 w-4 text-orange-600" />
          <AlertDescription className="text-orange-800">
            <span className="font-semibold">Proctoring Violations Detected: {submission.proctoringViolations}</span>
            <br />
            <span className="text-sm">Assessment activity monitoring detected {submission.proctoringViolations} violations during this submission.</span>
            {submission.violationDetails && submission.violationDetails.length > 0 && (
              <details className="mt-2">
                <summary className="cursor-pointer font-medium text-sm">View violation details</summary>
                <div className="mt-2 space-y-1 text-xs">
                  {submission.violationDetails.map((v, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <Badge variant="outline" className="text-xs">{v.type}</Badge>
                      <span>{new Date(v.timestamp).toLocaleString()}</span>
                    </div>
                  ))}
                </div>
              </details>
            )}
          </AlertDescription>
        </Alert>
      )}

      {/* Assessment Timing Card */}
      <Card className="mb-6">
        <CardHeader>
          <CardTitle>Assessment Timing & Status</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="flex items-center gap-3">
              <Clock className="w-5 h-5 text-muted-foreground" />
              <div>
                <div className="text-sm text-muted-foreground">Time Taken</div>
                <div className="font-semibold">{timeTakenMinutes}m {timeTakenSeconds}s</div>
              </div>
            </div>
            
            {submission.timeRemaining !== undefined && (
              <div className="flex items-center gap-3">
                <Timer className="w-5 h-5 text-muted-foreground" />
                <div>
                  <div className="text-sm text-muted-foreground">Time Remaining</div>
                  <div className={`font-semibold ${submission.timeRemaining > 0 ? 'text-blue-600' : 'text-gray-400'}`}>
                    {formatTimeRemaining(submission.timeRemaining)}
                  </div>
                </div>
              </div>
            )}
            
            {submission.submissionReason && (
              <div className="flex items-center gap-3">
                <XCircle className="w-5 h-5 text-muted-foreground" />
                <div>
                  <div className="text-sm text-muted-foreground">Submission Status</div>
                  <div className="font-semibold">
                    {getSubmissionReasonBadge(submission.submissionReason)}
                  </div>
                </div>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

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

      {/* Overall Feedback - HR/Admin View */}
      {submission.overallFeedback && (
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Candidate Assessment & Hiring Evaluation</CardTitle>
            <CardDescription>Comprehensive evaluation from a hiring perspective</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {/* HR Summary - Main assessment for hiring */}
              {submission.overallFeedback.hrSummary && (
                <div className="mb-4">
                  <h4 className="text-sm font-semibold mb-2 text-foreground">Overall Assessment:</h4>
                  <p className="text-sm text-foreground leading-relaxed bg-muted/50 p-4 rounded-md border-l-4 border-primary">
                    {submission.overallFeedback.hrSummary}
                  </p>
                </div>
              )}
              
              {/* Overall Score if available */}
              {submission.overallFeedback.overallScore !== undefined && (
                <div className="mb-4 p-3 bg-muted rounded-md">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-foreground">Assessment Score:</span>
                    <span className={`text-lg font-bold ${getScoreColor(submission.overallFeedback.overallScore, 100)}`}>
                      {submission.overallFeedback.overallScore}%
                    </span>
                  </div>
                </div>
              )}
              
              {/* Key Strengths - Hiring perspective */}
              {submission.overallFeedback.strengths && submission.overallFeedback.strengths.length > 0 && (
                <div>
                  <h4 className="text-sm font-semibold mb-2 text-foreground">Key Strengths & Competencies:</h4>
                  <ul className="list-disc pl-5 text-sm text-foreground space-y-1">
                    {submission.overallFeedback.strengths.map((s, i) => (
                      <li key={i}>{s}</li>
                    ))}
                  </ul>
                </div>
              )}
              
              {/* Areas of Concern - Hiring perspective */}
              {submission.overallFeedback.weaknesses && submission.overallFeedback.weaknesses.length > 0 && (
                <div>
                  <h4 className="text-sm font-semibold mb-2 text-foreground">Areas of Concern & Development Needs:</h4>
                  <ul className="list-disc pl-5 text-sm text-foreground space-y-1">
                    {submission.overallFeedback.weaknesses.map((w, i) => (
                      <li key={i}>{w}</li>
                    ))}
                  </ul>
                </div>
              )}
              
              {/* Hiring Recommendations */}
              {submission.overallFeedback.recommendations && submission.overallFeedback.recommendations.length > 0 && (
                <div>
                  <h4 className="text-sm font-semibold mb-2 text-foreground">Hiring Recommendations & Next Steps:</h4>
                  <ul className="list-disc pl-5 text-sm text-foreground space-y-1">
                    {submission.overallFeedback.recommendations.map((r, i) => (
                      <li key={i}>{r}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Charts */}
      <SubmissionCharts submission={submission} questions={questions} getScoreColor={getScoreColor} />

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

