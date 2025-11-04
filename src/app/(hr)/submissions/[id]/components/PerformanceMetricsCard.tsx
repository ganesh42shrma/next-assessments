'use client'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Clock, TrendingUp, AlertTriangle, XCircle, Timer } from 'lucide-react'
import type { SubmissionData, Question } from '../hooks/useSubmissionDetail'

interface Props {
  submission: SubmissionData
  questions: Question[]
}

export default function PerformanceMetricsCard({ submission, questions }: Props) {
  const questionMap = new Map(questions.map(q => [q._id, q]))
  const timeMs = new Date(submission.submittedAt).getTime() - new Date(submission.startedAt).getTime()
  const minutes = Math.floor(timeMs / 60000)
  const seconds = Math.floor((timeMs % 60000) / 1000)
  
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

  const types = ['code', 'mcq', 'short', 'scenario', 'audio']

  return (
    <Card className="hr-card">
      <CardHeader className="hr-card-header">
        <CardTitle className="flex items-center gap-2 hr-text-primary">
          <TrendingUp className="w-5 h-5" style={{ color: 'var(--hr-text-primary)' }} />
          Performance Metrics
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {(submission.proctoringViolations ?? 0) > 0 && (
            <Alert className="border-orange-500 bg-orange-50">
              <AlertTriangle className="h-4 w-4 text-orange-600" />
              <AlertDescription className="text-orange-800 text-sm">
                <span className="font-semibold">Proctoring Violations: {submission.proctoringViolations}</span>
                <br />
                <span className="text-xs">Activity monitoring detected {submission.proctoringViolations} violations</span>
              </AlertDescription>
            </Alert>
          )}
          
          {submission.submissionReason && submission.submissionReason !== 'completed' && (
            <div className="flex items-center justify-between py-2 px-3 bg-gray-50 rounded-md">
              <div className="flex items-center gap-2">
                <XCircle className="w-4 h-4 text-red-600" />
                <span className="text-sm font-medium">Submission Status</span>
              </div>
              {getSubmissionReasonBadge(submission.submissionReason)}
            </div>
          )}
          
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4" style={{ color: 'var(--hr-text-primary)' }} />
              <span className="text-sm hr-text-primary">Time Taken</span>
            </div>
            <span className="font-medium hr-text-primary">{minutes}m {seconds}s</span>
          </div>
          
          {submission.timeRemaining !== undefined && (
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Timer className="w-4 h-4" style={{ color: 'var(--hr-text-primary)' }} />
                <span className="text-sm hr-text-primary">Time Remaining</span>
              </div>
              <span className={`font-medium ${submission.timeRemaining > 0 ? 'text-blue-600' : 'text-gray-400'}`}>
                {formatTimeRemaining(submission.timeRemaining)}
              </span>
            </div>
          )}
          <div className="space-y-2">
            <div className="text-sm font-medium hr-text-primary">Performance by Type</div>
            {types.map(type => {
              const typeResponses = submission.responses.filter(r => questionMap.get(r.questionId)?.type === type)
              if (typeResponses.length === 0) return null
              const typeScore = typeResponses.reduce((sum, r) => sum + r.score, 0)
              const typeMax = typeResponses.reduce((sum, r) => sum + (questionMap.get(r.questionId)?.maxScore || 0), 0)
              const pct = Math.round((typeScore / typeMax) * 100)
              return (
                <div key={type} className="flex items-center justify-between">
                  <span className="text-sm capitalize hr-text-secondary">{type} ({typeResponses.length})</span>
                  <div className="flex items-center gap-2">
                    <span className="text-sm hr-text-primary">{typeScore}/{typeMax}</span>
                    <Badge className={pct >= 80 ? 'hr-badge-primary' : pct >= 60 ? 'hr-badge-secondary' : 'hr-badge-danger'}>{pct}%</Badge>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </CardContent>
    </Card>
  )
}


