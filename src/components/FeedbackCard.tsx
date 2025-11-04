'use client'

import { useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import { CheckCircle, XCircle, AlertTriangle, ChevronDown, ChevronUp, Flag, Play } from 'lucide-react'

interface FeedbackCardProps {
  question: {
    _id: string
    prompt: string
    type: string
    maxScore: number
    language?: string
  }
  userAnswer: string
  score: number
  maxScore: number
  aiFeedback?: {
    correctness: 'Correct' | 'Partially Correct' | 'Incorrect'
    score: number
    rationale: string
    suggestions: string[]
    flaggedIssues?: string[]
    transcription?: string
  }
  judge0Result?: {
    status: {
      id: number
      description: string
    }
    stdout?: string
    stderr?: string
    compile_output?: string
    time?: string
    memory?: string
  }
  aiInterviewResult?: {
    transcript?: string
    duration?: number
    userFeedback?: string
    detailedFeedback?: string
    evaluation?: {
      communication: number
      technicalKnowledge: number
      problemSolving: number
      overallScore: number
    }
  }
  questionNumber: number
  showDetailedFeedback?: boolean // For HR/Admin views
}

export default function FeedbackCard({
  question,
  userAnswer,
  score,
  maxScore,
  aiFeedback,
  judge0Result,
  aiInterviewResult,
  questionNumber,
  showDetailedFeedback = false,
}: FeedbackCardProps) {
  const [isExpanded, setIsExpanded] = useState(false)

  const percentage = Math.round((score / maxScore) * 100)
  
  const getCorrectnessIcon = () => {
    if (aiFeedback) {
      switch (aiFeedback.correctness) {
        case 'Correct':
          return <CheckCircle className="w-5 h-5 text-green-600" />
        case 'Partially Correct':
          return <AlertTriangle className="w-5 h-5 text-[var(--warning)]" />
        case 'Incorrect':
          return <XCircle className="w-5 h-5 text-red-600" />
      }
    }
    return score === maxScore ? 
      <CheckCircle className="w-5 h-5 text-green-600" /> : 
      <XCircle className="w-5 h-5 text-red-600" />
  }

  const getCorrectnessColor = () => {
    if (aiFeedback) {
      switch (aiFeedback.correctness) {
        case 'Correct':
          return 'bg-green-100 text-green-800'
        case 'Partially Correct':
          return 'bg-muted text-[var(--warning)]'
        case 'Incorrect':
          return 'bg-red-100 text-red-800'
      }
    }
    return score === maxScore ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
  }

  const getScoreColor = () => {
    if (percentage >= 80) return 'text-green-600'
    if (percentage >= 60) return 'text-[var(--warning)]'
    return 'text-red-600'
  }

  const truncateAnswer = (answer: string, maxLength: number = 200) => {
    if (answer.length <= maxLength) return answer
    return answer.substring(0, maxLength) + '...'
  }

  return (
    <Card className="hover:shadow-md transition-shadow">
      <CardHeader>
        <div className="flex justify-between items-start">
          <div className="flex-1">
            <CardTitle className="flex items-center gap-2">
              {getCorrectnessIcon()}
              Question {questionNumber}
              <Badge variant="outline" className="text-xs">
                {question.type.toUpperCase()}
              </Badge>
              {question.language && (
                <Badge variant="outline" className="text-xs">
                  {question.language.toUpperCase()}
                </Badge>
              )}
            </CardTitle>
            <p className="text-sm text-gray-600 mt-1">{question.prompt}</p>
          </div>
          <div className="flex items-center gap-2">
            <Badge className={getCorrectnessColor()}>
              {aiFeedback?.correctness || (score === maxScore ? 'Correct' : 'Incorrect')}
            </Badge>
            <span className={`font-bold ${getScoreColor()}`}>
              {score}/{maxScore}
            </span>
          </div>
        </div>
      </CardHeader>

      <CardContent>
        {/* Your Answer */}
        <div className="mb-4">
          <h4 className="font-medium text-sm mb-2">Your Answer:</h4>
          <div className="bg-gray-50 p-3 rounded-md">
            {question.type === 'code' ? (
              <pre className="text-sm font-mono whitespace-pre-wrap">
                {userAnswer}
              </pre>
            ) : question.type === 'audio' ? (
              <div className="flex items-center gap-2">
                <Play className="w-4 h-4" />
                <span className="text-sm">Audio Response</span>
                {aiFeedback?.transcription && (
                  <span className="text-xs text-gray-500">
                    (Transcribed: {truncateAnswer(aiFeedback.transcription, 100)})
                  </span>
                )}
              </div>
            ) : question.type === 'ai-interview' ? (
              <div className="space-y-2">
                {aiInterviewResult?.transcript && (
                  <div>
                    <p className="text-xs font-medium text-gray-700 mb-1">Interview Transcript:</p>
                    <p className="text-sm whitespace-pre-wrap">{truncateAnswer(aiInterviewResult.transcript, 300)}</p>
                  </div>
                )}
                {aiInterviewResult?.duration && (
                  <p className="text-xs text-gray-500">
                    Duration: {Math.floor(aiInterviewResult.duration / 60)}:{(aiInterviewResult.duration % 60).toString().padStart(2, '0')}
                  </p>
                )}
              </div>
            ) : (
              <p className="text-sm">{truncateAnswer(userAnswer)}</p>
            )}
          </div>
        </div>

        {/* AI Interview Results */}
        {aiInterviewResult && question.type === 'ai-interview' && (
          <div className="mb-4">
            <h4 className="font-medium text-sm mb-2">Interview Feedback:</h4>
            <div className="bg-purple-50 p-3 rounded-md space-y-3">
              {/* User Feedback (one-liner) */}
              {aiInterviewResult.userFeedback && (
                <div className="bg-white p-3 rounded border">
                  <p className="text-sm font-medium mb-1">Feedback:</p>
                  <p className="text-sm">{aiInterviewResult.userFeedback}</p>
                </div>
              )}

              {/* Detailed Feedback (for HR/Admin) */}
              {showDetailedFeedback && aiInterviewResult.detailedFeedback && (
                <div className="bg-white p-3 rounded border">
                  <p className="text-sm font-medium mb-1">Detailed Analysis:</p>
                  <p className="text-sm whitespace-pre-wrap">{aiInterviewResult.detailedFeedback}</p>
                </div>
              )}

              {/* Evaluation Metrics */}
              {aiInterviewResult.evaluation && (
                <div className="bg-white p-3 rounded border">
                  <p className="text-sm font-medium mb-2">Evaluation Scores:</p>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="flex justify-between">
                      <span className="text-xs text-gray-600">Communication:</span>
                      <span className="text-xs font-semibold">{aiInterviewResult.evaluation.communication}/10</span>
                    </div>
                    {question.type === 'ai-interview' && (
                      <>
                        <div className="flex justify-between">
                          <span className="text-xs text-gray-600">Technical Knowledge:</span>
                          <span className="text-xs font-semibold">{aiInterviewResult.evaluation.technicalKnowledge}/10</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-xs text-gray-600">Problem Solving:</span>
                          <span className="text-xs font-semibold">{aiInterviewResult.evaluation.problemSolving}/10</span>
                        </div>
                      </>
                    )}
                    <div className="flex justify-between col-span-2 border-t pt-2 mt-1">
                      <span className="text-xs font-semibold text-gray-700">Overall Score:</span>
                      <span className="text-xs font-bold">{aiInterviewResult.evaluation.overallScore}/10</span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* AI Feedback */}
        {aiFeedback && (
          <div className="mb-4">
            <h4 className="font-medium text-sm mb-2">Feedback:</h4>
            <div className="bg-blue-50 p-3 rounded-md">
              <p className="text-sm mb-2">{aiFeedback.rationale}</p>
              
              {aiFeedback.suggestions.length > 0 && (
                <div className="mt-2">
                  <p className="text-sm font-medium mb-1">Suggestions:</p>
                  <ul className="text-sm list-disc list-inside space-y-1">
                    {aiFeedback.suggestions.map((suggestion, index) => (
                      <li key={index}>{suggestion}</li>
                    ))}
                  </ul>
                </div>
              )}

              {aiFeedback.flaggedIssues && aiFeedback.flaggedIssues.length > 0 && (
                <div className="mt-2 p-2 bg-red-50 border border-red-200 rounded">
                  <div className="flex items-center gap-1 text-red-800 text-sm">
                    <Flag className="w-4 h-4" />
                    <span className="font-medium">Flagged Issues:</span>
                  </div>
                  <p className="text-sm text-red-700 mt-1">
                    {aiFeedback.flaggedIssues.join(', ')}
                  </p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Judge0 Results for Code Questions */}
        {judge0Result && (
          <div className="mb-4">
            <h4 className="font-medium text-sm mb-2">Code Execution Results:</h4>
            <div className="bg-gray-50 p-3 rounded-md space-y-2">
              <div className="flex items-center gap-2">
                <Badge variant={judge0Result.status.id === 3 ? 'default' : 'destructive'}>
                  {judge0Result.status.description}
                </Badge>
                {judge0Result.time && (
                  <span className="text-xs text-gray-600">
                    Time: {judge0Result.time}s
                  </span>
                )}
                {judge0Result.memory && (
                  <span className="text-xs text-gray-600">
                    Memory: {judge0Result.memory}KB
                  </span>
                )}
              </div>

              {judge0Result.stdout && (
                <div>
                  <p className="text-xs font-medium text-gray-700 mb-1">Output:</p>
                  <pre className="text-xs font-mono bg-white p-2 rounded border">
                    {judge0Result.stdout}
                  </pre>
                </div>
              )}

              {judge0Result.stderr && (
                <div>
                  <p className="text-xs font-medium text-red-700 mb-1">Errors:</p>
                  <pre className="text-xs font-mono bg-red-50 p-2 rounded border text-red-800">
                    {judge0Result.stderr}
                  </pre>
                </div>
              )}

              {judge0Result.compile_output && (
                <div>
                  <p className="text-xs font-medium text-orange-700 mb-1">Compile Output:</p>
                  <pre className="text-xs font-mono bg-orange-50 p-2 rounded border text-orange-800">
                    {judge0Result.compile_output}
                  </pre>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Expandable Details */}
        <Collapsible open={isExpanded} onOpenChange={setIsExpanded}>
          <CollapsibleTrigger asChild>
            <Button variant="outline" size="sm" className="w-full">
              {isExpanded ? (
                <>
                  <ChevronUp className="w-4 h-4 mr-2" />
                  Show Less
                </>
              ) : (
                <>
                  <ChevronDown className="w-4 h-4 mr-2" />
                  Show Full Answer
                </>
              )}
            </Button>
          </CollapsibleTrigger>
          <CollapsibleContent className="mt-2">
            <div className="bg-gray-50 p-3 rounded-md">
              {question.type === 'code' ? (
                <pre className="text-sm font-mono whitespace-pre-wrap">
                  {userAnswer}
                </pre>
              ) : (
                <p className="text-sm whitespace-pre-wrap">{userAnswer}</p>
              )}
            </div>
          </CollapsibleContent>
        </Collapsible>
      </CardContent>
    </Card>
  )
}
