'use client'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import type { SubmissionData, Question } from '../hooks/useSubmissionDetail'

interface Props {
  responses: SubmissionData['responses']
  questions: Question[]
  getScoreColor: (score: number, max: number) => string
}

export default function QuestionBreakdown({ responses, questions, getScoreColor }: Props) {
  const questionMap = new Map(questions.map(q => [q._id, q]))

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold">Question Breakdown</h2>
      {responses.map((response, index) => {
        const question = questionMap.get(response.questionId)
        if (!question) return null
        return (
          <Card key={response.questionId}>
            <CardHeader>
              <div className="flex justify-between items-start">
                <div className="flex-1">
                  <CardTitle className="text-lg">
                    Question {index + 1}
                    <Badge variant="outline" className="ml-2">{question.type.toUpperCase()}</Badge>
                    {question.language && <Badge variant="outline" className="ml-1">{question.language.toUpperCase()}</Badge>}
                  </CardTitle>
                  <p className="text-sm text-gray-600 mt-1">{question.prompt}</p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant={response.score === question.maxScore ? 'default' : 'secondary'}>
                    {response.score === question.maxScore ? 'Correct' : 'Incorrect'}
                  </Badge>
                  <span className={`font-bold ${getScoreColor(response.score, question.maxScore)}`}>
                    {response.score}/{question.maxScore}
                  </span>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div>
                  <h4 className="font-medium text-sm mb-2">Answer:</h4>
                  <div className="bg-gray-50 p-3 rounded-md">
                    {question.type === 'code' ? (
                      <pre className="text-sm font-mono whitespace-pre-wrap">{response.answer}</pre>
                    ) : question.type === 'ai-interview' ? (
                      <div className="space-y-2">
                        {(response as any).aiInterviewResult?.transcript && (
                          <div>
                            <p className="text-xs font-medium text-gray-700 mb-1">Interview Transcript:</p>
                            <p className="text-sm whitespace-pre-wrap">{(response as any).aiInterviewResult.transcript.substring(0, 500)}...</p>
                          </div>
                        )}
                        {(response as any).aiInterviewResult?.duration && (
                          <p className="text-xs text-gray-500">
                            Duration: {Math.floor((response as any).aiInterviewResult.duration / 60)}:{(((response as any).aiInterviewResult.duration % 60) as number).toString().padStart(2, '0')}
                          </p>
                        )}
                      </div>
                    ) : (
                      <p className="text-sm whitespace-pre-wrap">{response.answer}</p>
                    )}
                  </div>
                </div>

                {(response.aiFeedback || (response as any).aiFeedback) && (
                  <div>
                    <h4 className="font-medium text-sm mb-2">AI Feedback:</h4>
                    <div className="bg-blue-50 p-3 rounded-md">
                      {(response.aiInput || (response as any).aiInput)?.model && (
                        <p className="text-xs text-gray-600 mb-2"><span className="font-medium">Model:</span> {(response.aiInput || (response as any).aiInput)?.model}</p>
                      )}
                      {(response.aiFeedback || (response as any).aiFeedback)?.rationale && (
                        <p className="text-sm mb-2">{(response.aiFeedback || (response as any).aiFeedback).rationale}</p>
                      )}

                      {(() => {
                        const aiFeedback = response.aiFeedback || (response as any).aiFeedback
                        if (!aiFeedback) return null
                        return (
                          <>
                            {aiFeedback.suggestions?.length > 0 && (
                              <div className="mt-2">
                                <p className="text-sm font-medium mb-1">Suggestions:</p>
                                <ul className="text-sm list-disc list-inside space-y-1">
                                  {aiFeedback.suggestions.map((s: string, i: number) => (
                                    <li key={i}>{s}</li>
                                  ))}
                                </ul>
                              </div>
                            )}

                            {aiFeedback.flaggedIssues?.length > 0 && (
                              <div className="mt-2 p-2 bg-red-50 border border-red-200 rounded">
                                <p className="text-sm text-red-800">
                                  <strong>Flagged Issues:</strong> {aiFeedback.flaggedIssues.join(', ')}
                                </p>
                              </div>
                            )}

                            {question.type !== 'mcq' && aiFeedback.insights && (
                        <div className="mt-4">
                          <h5 className="text-sm font-medium mb-2">Insights</h5>
                              {aiFeedback.insights.rubricCoverage && (
                                <div className="mb-3">
                                  <p className="text-xs text-gray-700 mb-1">Must-include coverage</p>
                                  <div className="w-full bg-white rounded h-2 overflow-hidden border">
                                    <div className="bg-blue-600 h-2" style={{ width: `${Math.min(100, Math.max(0, Math.round((aiFeedback.insights.rubricCoverage.mustIncludeCovered || 0) * 100)))}%` }} />
                                  </div>
                                  <p className="text-[11px] text-gray-600 mt-1">Keywords matched: {aiFeedback.insights.rubricCoverage.keywordMatches || 0}</p>
                                  {aiFeedback.insights.rubricCoverage.misconceptionsFound?.length > 0 && (
                                    <p className="text-[11px] text-red-700 mt-1">Misconceptions: {aiFeedback.insights.rubricCoverage.misconceptionsFound.join(', ')}</p>
                                  )}
                                </div>
                              )}

                              {Array.isArray(aiFeedback.insights.scoreBreakdown) && aiFeedback.insights.scoreBreakdown.length > 0 && (
                                <div className="mb-3">
                                  <p className="text-xs text-gray-700 mb-1">Score breakdown</p>
                                  <div className="space-y-2">
                                    {aiFeedback.insights.scoreBreakdown.map((b: any, idx: number) => (
                                  <div key={idx}>
                                    <div className="flex justify-between text-[11px] text-gray-600">
                                      <span>{b.aspect}</span>
                                      <span>{b.score}/{b.max}</span>
                                    </div>
                                    <div className="w-full bg-white rounded h-2 overflow-hidden border">
                                      <div className="bg-green-600 h-2" style={{ width: `${Math.min(100, Math.max(0, Math.round((b.score / b.max) * 100)))}%` }} />
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}

                              <div className="grid md:grid-cols-3 gap-3">
                                {aiFeedback.insights.strengths?.length > 0 && (
                                  <div>
                                    <p className="text-xs font-medium mb-1">Strengths</p>
                                    <ul className="text-xs list-disc list-inside space-y-1">
                                      {aiFeedback.insights.strengths.map((s: string, i: number) => (
                                        <li key={i}>{s}</li>
                                      ))}
                                    </ul>
                                  </div>
                                )}
                                {aiFeedback.insights.weaknesses?.length > 0 && (
                                  <div>
                                    <p className="text-xs font-medium mb-1">Weaknesses</p>
                                    <ul className="text-xs list-disc list-inside space-y-1">
                                      {aiFeedback.insights.weaknesses.map((w: string, i: number) => (
                                        <li key={i}>{w}</li>
                                      ))}
                                    </ul>
                                  </div>
                                )}
                                {aiFeedback.insights.improvementAreas?.length > 0 && (
                                  <div>
                                    <p className="text-xs font-medium mb-1">Improvement Areas</p>
                                    <ul className="text-xs list-disc list-inside space-y-1">
                                      {aiFeedback.insights.improvementAreas.map((it: string, i: number) => (
                                        <li key={i}>{it}</li>
                                      ))}
                                    </ul>
                                  </div>
                                )}
                              </div>
                              <div className="mt-2 flex flex-wrap gap-2">
                                {aiFeedback.insights.complexityEstimate && (
                                  <Badge variant="outline">Complexity: {aiFeedback.insights.complexityEstimate}</Badge>
                                )}
                                {aiFeedback.insights.hallucinationRisk && (
                                  <Badge variant="outline">Hallucination Risk: {aiFeedback.insights.hallucinationRisk}</Badge>
                                )}
                              </div>
                            </div>
                          )}
                          </>
                        )
                      })()}
                    </div>
                  </div>
                )}

                {(response as any).aiInterviewResult && question.type === 'ai-interview' && (
                  <div>
                    <h4 className="font-medium text-sm mb-2">AI Interview Results:</h4>
                    <div className="bg-purple-50 p-3 rounded-md space-y-3">
                      {(response as any).aiInterviewResult.userFeedback && (
                        <div className="bg-white p-3 rounded border">
                          <p className="text-sm font-medium mb-1">User Feedback:</p>
                          <p className="text-sm">{(response as any).aiInterviewResult.userFeedback}</p>
                        </div>
                      )}
                      {(response as any).aiInterviewResult.detailedFeedback && (
                        <div className="bg-white p-3 rounded border">
                          <p className="text-sm font-medium mb-1">Detailed Analysis:</p>
                          <p className="text-sm whitespace-pre-wrap">{(response as any).aiInterviewResult.detailedFeedback}</p>
                        </div>
                      )}
                      {(response as any).aiInterviewResult.evaluation && (
                        <div className="bg-white p-3 rounded border">
                          <p className="text-sm font-medium mb-2">Evaluation Scores:</p>
                          <div className="grid grid-cols-2 gap-2">
                            <div className="flex justify-between">
                              <span className="text-xs text-gray-600">Communication:</span>
                              <span className="text-xs font-semibold">{(response as any).aiInterviewResult.evaluation.communication}/10</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-xs text-gray-600">Technical Knowledge:</span>
                              <span className="text-xs font-semibold">{(response as any).aiInterviewResult.evaluation.technicalKnowledge}/10</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-xs text-gray-600">Problem Solving:</span>
                              <span className="text-xs font-semibold">{(response as any).aiInterviewResult.evaluation.problemSolving}/10</span>
                            </div>
                            <div className="flex justify-between col-span-2 border-t pt-2 mt-1">
                              <span className="text-xs font-semibold text-gray-700">Overall Score:</span>
                              <span className="text-xs font-bold">{(response as any).aiInterviewResult.evaluation.overallScore}/10</span>
                            </div>
                          </div>
                        </div>
                      )}
                      {(response as any).aiInterviewResult.transcript && (
                        <div className="bg-white p-3 rounded border">
                          <p className="text-sm font-medium mb-1">Full Transcript:</p>
                          <pre className="text-xs whitespace-pre-wrap max-h-64 overflow-y-auto">{(response as any).aiInterviewResult.transcript}</pre>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {response.judge0Result && (
                  <div>
                    <h4 className="font-medium text-sm mb-2">Code Execution Results:</h4>
                    <div className="bg-gray-50 p-3 rounded-md space-y-2">
                      <div className="flex items-center gap-2">
                        <Badge variant={response.judge0Result.status.id === 3 ? 'default' : 'destructive'}>
                          {response.judge0Result.status.description}
                        </Badge>
                        {response.judge0Result.time && (
                          <span className="text-xs text-gray-600">Time: {response.judge0Result.time}s</span>
                        )}
                      </div>
                      {response.judge0Result.stdout && (
                        <div>
                          <p className="text-xs font-medium text-gray-700 mb-1">Output:</p>
                          <pre className="text-xs font-mono bg-white p-2 rounded border">{response.judge0Result.stdout}</pre>
                        </div>
                      )}
                      {response.judge0Result.stderr && (
                        <div>
                          <p className="text-xs font-medium text-red-700 mb-1">Errors:</p>
                          <pre className="text-xs font-mono bg-red-50 p-2 rounded border text-red-800">{response.judge0Result.stderr}</pre>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        )
      })}
    </div>
  )
}


