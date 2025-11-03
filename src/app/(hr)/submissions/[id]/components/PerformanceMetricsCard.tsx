'use client'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Clock, TrendingUp } from 'lucide-react'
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
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4" style={{ color: 'var(--hr-text-primary)' }} />
              <span className="text-sm hr-text-primary">Time Taken</span>
            </div>
            <span className="font-medium hr-text-primary">{minutes}m {seconds}s</span>
          </div>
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


