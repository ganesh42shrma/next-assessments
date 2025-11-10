'use client'

import LoadingView from './components/LoadingView'
import UnauthorizedView from './components/UnauthorizedView'
import SubmissionHeader from './components/SubmissionHeader'
import OverallPerformanceCard from './components/OverallPerformanceCard'
import PerformanceMetricsCard from './components/PerformanceMetricsCard'
import AIAnalysisDashboard from './components/AIAnalysisDashboard'
import QuestionBreakdown from './components/QuestionBreakdown'
import OverallFeedbackCard from './components/OverallFeedbackCard'
import SubmissionCharts from './components/SubmissionCharts'
import { useSubmissionDetail } from './hooks/useSubmissionDetail'
import { Button } from '@/components/ui/button'
import Link from 'next/link'

export default function SubmissionDetailPage() {
  const { status, submission, questions, loading, error, downloadPDF, sendEmail, togglePublishResults, formatDate, getScoreColor } = useSubmissionDetail()

  if (status === 'loading' || loading) return <LoadingView />
  if (status === 'unauthenticated') return <UnauthorizedView />

  if (error || !submission) {
    return (
      <div className="container mx-auto p-6">
        <div className="text-center">
          <h1 className="text-2xl font-bold mb-4">Submission not found</h1>
          <p className="text-gray-600 mb-4">{error || 'The requested submission could not be found.'}</p>
          <Link href="/hr/dashboard">
            <Button>Back to Dashboard</Button>
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="container mx-auto p-6 hr-theme">
      <SubmissionHeader 
        submission={submission} 
        formatDate={formatDate} 
        onDownloadPDF={downloadPDF} 
        onSendEmail={sendEmail}
        onTogglePublish={togglePublishResults}
      />
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        <OverallPerformanceCard totalScore={submission.totalScore} maxTotalScore={submission.maxTotalScore} />
        <PerformanceMetricsCard submission={submission} questions={questions} />
      </div>
      {submission.overallFeedback && (
        <OverallFeedbackCard overallFeedback={submission.overallFeedback} getScoreColor={getScoreColor} />
      )}
      <SubmissionCharts submission={submission} questions={questions} getScoreColor={getScoreColor} />
      <AIAnalysisDashboard submission={submission} questions={questions} />
      <QuestionBreakdown responses={submission.responses} questions={questions} getScoreColor={getScoreColor} />
    </div>
  )
}
