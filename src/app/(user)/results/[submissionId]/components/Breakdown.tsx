'use client'

import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { CheckCircle, XCircle, AlertTriangle } from 'lucide-react'

interface Props {
  items: Array<{
    question: any
    response: any
    localStatus: 'Correct' | 'Incorrect' | 'Partially Correct'
    aiStatus: ('Correct' | 'Incorrect' | 'Partially Correct') | null
  }>
  overallFeedback?: {
    userFeedback?: string
    strengths?: string[]
    weaknesses?: string[]
    recommendations?: string[]
  }
}

function StatusIcon({ status }: { status: Props['items'][number]['localStatus'] }) {
  if (status === 'Correct') return <CheckCircle className="w-5 h-5 text-green-600" />
  if (status === 'Partially Correct') return <AlertTriangle className="w-5 h-5 text-[var(--warning)]" />
  return <XCircle className="w-5 h-5 text-red-600" />
}

const getBadgeVariant = (status: 'Correct' | 'Incorrect' | 'Partially Correct') => {
  if (status === 'Correct') return 'default' as const
  if (status === 'Partially Correct') return 'secondary' as const
  return 'destructive' as const
}

export default function Breakdown({ items, overallFeedback }: Props) {
  return (
    <div className="space-y-4">
      {overallFeedback?.userFeedback && (
        <Card className="bg-blue-50 border-blue-200">
          <CardContent className="py-4">
            <h3 className="text-lg font-semibold mb-2">Overall Feedback</h3>
            <p className="text-sm text-gray-700 mb-4">{overallFeedback.userFeedback}</p>
            {overallFeedback.strengths && overallFeedback.strengths.length > 0 && (
              <div className="mb-3">
                <h4 className="text-sm font-medium mb-1">Strengths:</h4>
                <ul className="list-disc pl-5 text-sm text-gray-700 space-y-1">
                  {overallFeedback.strengths.map((s, i) => (
                    <li key={i}>{s}</li>
                  ))}
                </ul>
              </div>
            )}
            {overallFeedback.weaknesses && overallFeedback.weaknesses.length > 0 && (
              <div className="mb-3">
                <h4 className="text-sm font-medium mb-1">Areas for Improvement:</h4>
                <ul className="list-disc pl-5 text-sm text-gray-700 space-y-1">
                  {overallFeedback.weaknesses.map((w, i) => (
                    <li key={i}>{w}</li>
                  ))}
                </ul>
              </div>
            )}
            {overallFeedback.recommendations && overallFeedback.recommendations.length > 0 && (
              <div>
                <h4 className="text-sm font-medium mb-1">Recommendations:</h4>
                <ul className="list-disc pl-5 text-sm text-gray-700 space-y-1">
                  {overallFeedback.recommendations.map((r, i) => (
                    <li key={i}>{r}</li>
                  ))}
                </ul>
              </div>
            )}
          </CardContent>
        </Card>
      )}
      <h2 className="text-2xl font-bold">Question Breakdown</h2>
      {items.map((item, index) => (
        <Card key={item.response.questionId}>
          <CardContent className="py-4 space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <StatusIcon status={item.localStatus} />
                <div>
                  <div className="font-medium">Question {index + 1}</div>
                  <div className="text-xs text-gray-600 line-clamp-1">{item.question?.prompt}</div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant={getBadgeVariant(item.localStatus)}>
                  Auto: {item.localStatus}
                </Badge>
                {item.aiStatus && (
                  <Badge variant={getBadgeVariant(item.aiStatus)}>
                    AI: {item.aiStatus}
                  </Badge>
                )}
              </div>
            </div>

            {/* Only show Judge0 information for coding questions */}
            {item.question?.type === 'code' && item.response?.judge0Result && (
              <>
                <div className="text-sm text-gray-700 grid grid-cols-1 md:grid-cols-3 gap-2">
                  <div>
                    <span className="font-medium">Judge0 Status:</span> {item.response.judge0Result.status?.description || 'N/A'}
                  </div>
                  <div>
                    <span className="font-medium">Tests Passed:</span> {typeof item.response.judge0Result.passedTests === 'number' && typeof item.response.judge0Result.totalTests === 'number' ? `${item.response.judge0Result.passedTests}/${item.response.judge0Result.totalTests} (${Math.round((item.response.judge0Result.passedTests / (item.response.judge0Result.totalTests || 1)) * 100)}%)` : 'N/A'}
                  </div>
                  <div>
                    <span className="font-medium">Time:</span> {item.response.judge0Result.time ? `${item.response.judge0Result.time}s` : 'N/A'}
                  </div>
                </div>

                {(item.response.judge0Result.stderr || item.response.judge0Result.compile_output) && (
                  <div className="text-xs text-red-700 bg-red-50 border border-red-100 rounded p-2 whitespace-pre-wrap">
                    {item.response.judge0Result.compile_output || item.response.judge0Result.stderr}
                  </div>
                )}
                {item.response.judge0Result.stdout && (
                  <div className="text-xs text-gray-700 bg-gray-50 border rounded p-2 whitespace-pre-wrap">
                    {item.response.judge0Result.stdout}
                  </div>
                )}
              </>
            )}

            {item.response?.aiFeedback && (
              <div className="mt-2 bg-blue-50 p-3 rounded-md space-y-2">
                {item.response.aiFeedback.rationale && (
                  <div>
                    <div className="text-sm font-medium mb-1">Feedback:</div>
                    <p className="text-sm text-gray-700">{item.response.aiFeedback.rationale}</p>
                  </div>
                )}
                {Array.isArray(item.response.aiFeedback.suggestions) && item.response.aiFeedback.suggestions.length > 0 && (
                  <div>
                    <div className="text-sm font-medium mb-1">Suggestions:</div>
                    <ul className="list-disc pl-5 text-sm text-gray-700 space-y-1">
                      {item.response.aiFeedback.suggestions.map((s: string, i: number) => (
                        <li key={i}>{s}</li>
                      ))}
                    </ul>
                  </div>
                )}
                {Array.isArray(item.response.aiFeedback.userImprovementTips) && item.response.aiFeedback.userImprovementTips.length > 0 && (
                  <div>
                    <div className="text-sm font-medium mb-1">Improvement Tips:</div>
                    <ul className="list-disc pl-5 text-sm text-gray-700 space-y-1">
                      {item.response.aiFeedback.userImprovementTips.map((tip: string, i: number) => (
                        <li key={i}>{tip}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}

            {item.response?.aiInterviewResult && item.question?.type === 'ai-interview' && (
              <div className="mt-2">
                <div className="text-sm font-medium mb-1">Interview Feedback</div>
                <div className="text-sm text-gray-700 bg-purple-50 p-3 rounded-md">
                  {item.response.aiInterviewResult.userFeedback && (
                    <p className="mb-2">{item.response.aiInterviewResult.userFeedback}</p>
                  )}
                  {item.response.aiInterviewResult.evaluation && (
                    <div className="text-xs text-gray-600">
                      Overall Score: {item.response.aiInterviewResult.evaluation.overallScore}/10
                    </div>
                  )}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      ))}
    </div>
  )
}


