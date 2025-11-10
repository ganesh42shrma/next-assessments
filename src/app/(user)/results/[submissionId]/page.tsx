'use client'

import { Button } from '@/components/ui/button'
import Link from 'next/link'
import Header from './components/Header'
import Summary from './components/Summary'
import Breakdown from './components/Breakdown'
import { useResults } from './hooks/useResults'

export default function ResultsPage() {
  const { status, submission, questions, loading, error, isGrading } = useResults()

  if (status === 'loading' || loading) {
    return (
      <div className="container mx-auto p-6">
        <div className="flex items-center justify-center h-64">
          <div className="text-lg">Loading results...</div>
        </div>
      </div>
    )
  }

  if (isGrading) {
    return (
      <div className="container mx-auto p-6">
        <div className="flex flex-col items-center justify-center h-64">
          <div className="text-lg font-semibold mb-2">Grading in progress...</div>
          <div className="text-sm text-muted-foreground">Your assessment is being graded. This page will update automatically.</div>
        </div>
      </div>
    )
  }

  if (status === 'unauthenticated') {
    return (
      <div className="container mx-auto p-6">
        <div className="text-center">
          <h1 className="text-2xl font-bold mb-4">Please log in to view results</h1>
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
          <h1 className="text-2xl font-bold mb-4">Results not found</h1>
          <p className="text-gray-600 mb-4">{error || 'The requested results could not be found.'}</p>
          <Link href="/user/dashboard">
            <Button>Back to Dashboard</Button>
          </Link>
        </div>
      </div>
    )
  }

  const questionMap = new Map(questions.map(q => [q._id, q]))

  const getLocalStatus = (response: any, question: any): 'Correct' | 'Incorrect' | 'Partially Correct' => {
    if (!question) return 'Incorrect'
    
    // Use correctness field from API if available (calculated server-side from score)
    if (response?.correctness) {
      return response.correctness as 'Correct' | 'Incorrect' | 'Partially Correct'
    }
    
    // Fallback: try to determine from score if available
    const maxScore = typeof question.maxScore === 'number' ? question.maxScore : 0
    const score = typeof response?.score === 'number' ? response.score : 0

    if (maxScore > 0 && score !== undefined) {
      if (score >= maxScore) return 'Correct'
      if (score > 0 && score < maxScore) return 'Partially Correct'
      return 'Incorrect'
    }

    // Fallback: use aiFeedback correctness if available
    if (response?.aiFeedback?.correctness) {
      return response.aiFeedback.correctness as 'Correct' | 'Incorrect' | 'Partially Correct'
    }

    // Fallback based on question type (for legacy support)
    if (question.type === 'mcq') {
      const userAnswer = (response?.answer || '').trim()
      const answerKey = (question.answerKey || '').trim()
      return userAnswer && answerKey && userAnswer.toLowerCase() === answerKey.toLowerCase()
        ? 'Correct'
        : 'Incorrect'
    }

    // Fallback: use judge0 result for code questions
    const statusId = response?.judge0Result?.status?.id
    if (typeof statusId === 'number') {
      if (statusId === 3) return 'Correct'
      const passed = response?.judge0Result?.passedTests
      const total = response?.judge0Result?.totalTests
      if (typeof passed === 'number' && typeof total === 'number' && total > 0 && passed > 0) return 'Partially Correct'
      return 'Incorrect'
    }

    return 'Incorrect'
  }

  const results = submission.responses.map((r) => {
    const q = questionMap.get(r.questionId)
    const localStatus = getLocalStatus(r, q)
    const aiStatus = r?.aiFeedback?.correctness ?? null
    return { question: q, response: r, localStatus, aiStatus }
  })

  const numCorrectLocal = results.filter(r => r.localStatus === 'Correct').length
  const numPartialLocal = results.filter(r => r.localStatus === 'Partially Correct').length
  const numIncorrectLocal = results.filter(r => r.localStatus === 'Incorrect').length

  const aiStatuses = results.map(r => r.aiStatus).filter((s): s is 'Correct' | 'Partially Correct' | 'Incorrect' => Boolean(s))
  const aiCounts = {
    correct: aiStatuses.filter(s => s === 'Correct').length,
    partial: aiStatuses.filter(s => s === 'Partially Correct').length,
    incorrect: aiStatuses.filter(s => s === 'Incorrect').length,
  }
  const hasAiEvaluations = aiStatuses.length > 0

  const timeTakenMs = submission.submittedAt && submission.startedAt
    ? (new Date(submission.submittedAt).getTime() - new Date(submission.startedAt).getTime())
    : 0
  const minutes = Math.max(0, Math.floor(timeTakenMs / 60000))
  const seconds = Math.max(0, Math.floor((timeTakenMs % 60000) / 1000))

  return (
    <div className="container mx-auto p-6">
      <Header
        title={submission.assignment.title}
        submittedAt={submission.submittedAt}
        numQuestions={submission.responses.length}
      />
      <Summary
        localStats={{
          correct: numCorrectLocal,
          partial: numPartialLocal,
          incorrect: numIncorrectLocal,
        }}
        aiStats={hasAiEvaluations ? aiCounts : undefined}
        minutes={minutes}
        seconds={seconds}
        proctoringViolations={submission.proctoringViolations}
        submissionReason={submission.submissionReason}
        timeRemaining={submission.timeRemaining}
      />
      <Breakdown items={results} overallFeedback={submission.overallFeedback} />
      <div className="mt-8 text-sm text-gray-600">Detailed scores and AI insights are available to HR only.</div>
    </div>
  )
}
