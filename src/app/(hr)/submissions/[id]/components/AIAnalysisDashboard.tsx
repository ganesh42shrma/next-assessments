'use client'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Brain, Code, Target } from 'lucide-react'
import type { SubmissionData, Question } from '../hooks/useSubmissionDetail'

interface Props {
  submission: SubmissionData
  questions: Question[]
}

export default function AIAnalysisDashboard({ submission, questions }: Props) {
  const questionMap = new Map(questions.map(q => [q._id, q]))
  return (
    <Card className="hr-card mb-8">
      <CardHeader className="hr-card-header">
        <CardTitle className="flex items-center gap-2 hr-text-primary">
          <Brain className="w-5 h-5" style={{ color: 'var(--hr-text-primary)' }} />
          AI Analysis Dashboard
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="space-y-3">
            <h4 className="font-medium flex items-center gap-2 hr-text-primary">
              <Code className="w-4 h-4" style={{ color: 'var(--hr-text-primary)' }} />
              Code Quality
            </h4>
            {submission.responses.map((response, index) => {
              const question = questionMap.get(response.questionId)
              if (question?.type !== 'code' || !response.judge0Result) return null
              const passed = response.judge0Result.passedTests || 0
              const total = response.judge0Result.totalTests || 1
              const pct = Math.round((passed / total) * 100)
              return (
                <div key={response.questionId} className="space-y-2">
                  <div className="text-sm font-medium">Question {index + 1}</div>
                  <div className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="hr-text-secondary">Tests Passed</span>
                      <span className="hr-text-primary">{passed}/{total} ({pct}%)</span>
                    </div>
                    <div className="hr-progress rounded-full h-2 overflow-hidden">
                      <div className="hr-progress-fill h-full transition-all duration-300" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                  <div className="text-xs hr-text-muted">Status: {response.judge0Result.status?.description || 'Unknown'}</div>
                  {response.judge0Result.time && (
                    <div className="text-xs hr-text-muted">Execution Time: {response.judge0Result.time}s</div>
                  )}
                </div>
              )
            })}
          </div>

          <div className="space-y-3">
            <h4 className="font-medium flex items-center gap-2 hr-text-primary">
              <Target className="w-4 h-4" style={{ color: 'var(--hr-text-primary)' }} />
              AI Insights Summary
            </h4>
            {submission.responses.map((response, index) => {
              const question = questionMap.get(response.questionId)
              if (!response.aiFeedback || question?.type === 'mcq') return null
              return (
                <div key={response.questionId} className="space-y-2">
                  <div className="text-sm font-medium hr-text-primary">Question {index + 1}</div>
                  <div className="text-xs space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-medium hr-text-secondary">Correctness:</span>
                      <Badge className={response.aiFeedback.correctness === 'Correct' ? 'hr-badge-primary' : response.aiFeedback.correctness === 'Partially Correct' ? 'hr-badge-secondary' : 'hr-badge-danger'}>
                        {response.aiFeedback.correctness}
                      </Badge>
                    </div>
                    {response.aiFeedback.insights?.complexityEstimate && (
                      <div className="flex items-center gap-2">
                        <span className="font-medium hr-text-secondary">Complexity:</span>
                        <Badge className="hr-badge-warning">{response.aiFeedback.insights.complexityEstimate}</Badge>
                      </div>
                    )}
                    {response.aiFeedback.insights?.hallucinationRisk && (
                      <div className="flex items-center gap-2">
                        <span className="font-medium hr-text-secondary">Risk:</span>
                        <Badge className={response.aiFeedback.insights.hallucinationRisk === 'Low' ? 'hr-badge-success' : response.aiFeedback.insights.hallucinationRisk === 'Medium' ? 'hr-badge-warning' : 'hr-badge-danger'}>
                          {response.aiFeedback.insights.hallucinationRisk}
                        </Badge>
                      </div>
                    )}
                  </div>
                </div>
              )
            })}
          </div>

          <div className="space-y-3">
            <h4 className="font-medium hr-text-primary">Key Insights</h4>
            {submission.responses.map((response, index) => {
              const question = questionMap.get(response.questionId)
              if (!response.aiFeedback?.insights || question?.type === 'mcq') return null
              return (
                <div key={response.questionId} className="space-y-2">
                  <div className="text-sm font-medium hr-text-primary">Question {index + 1}</div>
                  <div className="text-xs space-y-2">
                    {response.aiFeedback.insights.strengths?.length > 0 && (
                      <div>
                        <div className="font-medium" style={{ color: 'var(--hr-text-primary)' }}>Strengths:</div>
                        <ul className="list-disc list-inside ml-2 space-y-1 hr-text-secondary">
                          {response.aiFeedback.insights.strengths.slice(0, 2).map((s: string, i: number) => (
                            <li key={i}>{s}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                    {response.aiFeedback.insights.weaknesses?.length > 0 && (
                      <div>
                        <div className="font-medium" style={{ color: 'var(--hr-text-primary)' }}>Areas for Improvement:</div>
                        <ul className="list-disc list-inside ml-2 space-y-1 hr-text-secondary">
                          {response.aiFeedback.insights.weaknesses.slice(0, 2).map((w: string, i: number) => (
                            <li key={i}>{w}</li>
                          ))}
                        </ul>
                      </div>
                    )}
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


