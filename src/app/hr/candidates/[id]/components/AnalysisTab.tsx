'use client'

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { MessageSquare } from 'lucide-react'

function getQuestionTypeIcon(type: string) {
  return <MessageSquare className="w-4 h-4" />
}

function getCorrectnessBadge(correctness: string) {
  switch (correctness) {
    case 'Correct': return 'hr-badge-success'
    case 'Partially Correct': return 'hr-badge-warning'
    case 'Incorrect': return 'hr-badge-danger'
    default: return 'hr-badge-secondary'
  }
}

export default function AnalysisTab({ submissions }: { submissions: any[] }) {
  return (
    <Card className="hr-card">
      <CardHeader className="hr-card-header">
        <CardTitle className="hr-text-primary">AI Analysis Results</CardTitle>
        <CardDescription className="hr-text-secondary">Detailed AI feedback and analysis for each question</CardDescription>
      </CardHeader>
      <CardContent>
        {submissions.length === 0 ? (
          <div className="text-center py-8">
            <MessageSquare className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-500">No AI analysis available</p>
          </div>
        ) : (
          <div className="space-y-6">
            {submissions.map((submission: any) => (
              <Card key={submission._id} className="hr-card">
                <CardHeader className="hr-card-header">
                  <CardTitle className="hr-text-primary text-lg">{submission.assignment.title}</CardTitle>
                  <CardDescription className="hr-text-secondary">
                    Score: {submission.totalScore}/{submission.maxTotalScore} ({Math.round((submission.totalScore / submission.maxTotalScore) * 100)}%)
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {submission.responses.map((response: any, index: number) => {
                      const qMeta = response.question || response.questionId
                      const prompt = qMeta?.prompt || 'Question'
                      const qType = qMeta?.type || 'unknown'
                      const maxScore = qMeta?.maxScore ?? response.question?.maxScore ?? 0
                      const ai = response.aiFeedback || { correctness: 'Unknown', score: 0, rationale: '', suggestions: [], flaggedIssues: [] }
                      return (
                        <div key={index} className="border rounded-lg p-4" style={{ borderColor: 'var(--hr-border-subtle)' }}>
                          <div className="flex items-start justify-between mb-3">
                            <div className="flex-1">
                              <h4 className="font-semibold hr-text-primary mb-2">
                                Question {index + 1}: {prompt.substring(0, 100)}{prompt.length > 100 && '...'}
                              </h4>
                              <div className="flex items-center gap-2 mb-2">
                                {getQuestionTypeIcon(qType)}
                                <Badge className="hr-badge-secondary capitalize">{qType}</Badge>
                                <span className="text-sm hr-text-secondary">Max Score: {maxScore}</span>
                              </div>
                            </div>
                            <div className="text-right">
                              <p className="text-lg font-bold hr-text-primary">{response.score}/{maxScore}</p>
                              <Badge className={getCorrectnessBadge(ai.correctness)}>{ai.correctness}</Badge>
                            </div>
                          </div>
                          <div className="space-y-3">
                            <div>
                              <h5 className="font-medium hr-text-primary mb-1">Answer:</h5>
                              <p className="text-sm hr-text-secondary bg-gray-50 p-2 rounded">{response.answer || 'No answer provided'}</p>
                            </div>
                            <div>
                              <h5 className="font-medium hr-text-primary mb-1">AI Rationale:</h5>
                              <p className="text-sm hr-text-secondary">{ai.rationale || 'No rationale available'}</p>
                            </div>
                            {Array.isArray(ai.suggestions) && ai.suggestions.length > 0 && (
                              <div>
                                <h5 className="font-medium hr-text-primary mb-1">Suggestions:</h5>
                                <ul className="text-sm hr-text-secondary list-disc list-inside">
                                  {ai.suggestions.map((s: string, idx: number) => (<li key={idx}>{s}</li>))}
                                </ul>
                              </div>
                            )}
                            {Array.isArray(ai.flaggedIssues) && ai.flaggedIssues.length > 0 && (
                              <div>
                                <h5 className="font-medium text-red-600 mb-1">Flagged Issues:</h5>
                                <ul className="text-sm text-red-600 list-disc list-inside">
                                  {ai.flaggedIssues.map((issue: string, idx: number) => (<li key={idx}>{issue}</li>))}
                                </ul>
                              </div>
                            )}
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}


