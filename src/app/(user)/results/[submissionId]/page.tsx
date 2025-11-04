'use client'

import { Button } from '@/components/ui/button'
import Link from 'next/link'
import Header from './components/Header'
import Summary from './components/Summary'
import Breakdown from './components/Breakdown'
import { useResults } from './hooks/useResults'

export default function ResultsPage() {
  const { status, submission, questions, loading, error } = useResults()

  if (status === 'loading' || loading) {
    return (
      <div className="container mx-auto p-6">
        <div className="flex items-center justify-center h-64">
          <div className="text-lg">Loading results...</div>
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

  const getResponseCorrectness = (response: any, question: any): 'Correct' | 'Incorrect' | 'Partially Correct' => {
    if (response?.aiFeedback?.correctness) {
      return response.aiFeedback.correctness
    }
    const statusId = response?.judge0Result?.status?.id
    if (typeof statusId === 'number') {
      if (statusId === 3) return 'Correct'
      // treat any non-accepted but with passedTests info as partial
      const passed = response?.judge0Result?.passedTests
      const total = response?.judge0Result?.totalTests
      if (typeof passed === 'number' && typeof total === 'number' && total > 0 && passed > 0) return 'Partially Correct'
      return 'Incorrect'
    }
    return 'Incorrect'
  }

  const results = submission.responses.map((r) => {
    const q = questionMap.get(r.questionId)
    const status = q ? getResponseCorrectness(r, q) : 'Incorrect'
    return { question: q, response: r, status }
  })

  const numCorrect = results.filter(r => r.status === 'Correct').length
  const numPartial = results.filter(r => r.status === 'Partially Correct').length
  const numIncorrect = results.filter(r => r.status === 'Incorrect').length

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
        numCorrect={numCorrect}
        numPartial={numPartial}
        numIncorrect={numIncorrect}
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
