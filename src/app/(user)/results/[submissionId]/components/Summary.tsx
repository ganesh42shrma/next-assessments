'use client'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { AlertTriangle, XCircle } from 'lucide-react'

interface Props {
  localStats: {
    correct: number
    partial: number
    incorrect: number
  }
  aiStats?: {
    correct: number
    partial: number
    incorrect: number
  }
  minutes: number
  seconds: number
  proctoringViolations?: number
  submissionReason?: string
  timeRemaining?: number
}

export default function Summary({ 
  localStats,
  aiStats,
  minutes, 
  seconds,
  proctoringViolations = 0,
  submissionReason = 'completed',
  timeRemaining = 0
}: Props) {
  const getSubmissionReasonText = (reason: string) => {
    switch (reason) {
      case 'max_violations':
        return 'Assessment ended due to maximum proctoring violations'
      case 'time_expired':
        return 'Assessment ended due to time expiration'
      case 'manual':
        return 'Assessment manually ended'
      default:
        return null
    }
  }

  const reasonText = getSubmissionReasonText(submissionReason)
  
  const formatTimeRemaining = (seconds: number) => {
    const hours = Math.floor(seconds / 3600)
    const mins = Math.floor((seconds % 3600) / 60)
    const secs = seconds % 60
    if (hours > 0) return `${hours}h ${mins}m ${secs}s`
    if (mins > 0) return `${mins}m ${secs}s`
    return `${secs}s`
  }

  return (
    <>
      {reasonText && (
        <Alert variant="destructive" className="mb-6">
          <XCircle className="h-4 w-4" />
          <AlertDescription className="font-semibold">
            {reasonText}
          </AlertDescription>
        </Alert>
      )}
      
      {proctoringViolations > 0 && (
        <Alert className="mb-6 border-orange-500 bg-orange-50">
          <AlertTriangle className="h-4 w-4 text-orange-600" />
          <AlertDescription className="text-orange-800">
            <span className="font-semibold">Proctoring Violations Detected: {proctoringViolations}</span>
            <br />
            <span className="text-sm">Your assessment activity was monitored and violations were recorded.</span>
          </AlertDescription>
        </Alert>
      )}

      <Card className="mb-8">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">Assessment Summary</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <div className="space-y-4 rounded-lg border border-emerald-100 bg-emerald-50 p-4">
              <div>
                <h3 className="text-sm font-semibold text-emerald-700 uppercase tracking-wide">Auto Grading</h3>
                <p className="text-sm text-emerald-800">Based on configured answer keys and test cases.</p>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="text-center">
                  <div className="text-3xl font-bold text-green-600">{localStats.correct}</div>
                  <div className="text-sm text-emerald-700">Correct</div>
                </div>
                <div className="text-center">
                  <div className="text-3xl font-bold text-[var(--warning)]">{localStats.partial}</div>
                  <div className="text-sm text-emerald-700">Partial</div>
                </div>
                <div className="text-center">
                  <div className="text-3xl font-bold text-red-600">{localStats.incorrect}</div>
                  <div className="text-sm text-emerald-700">Incorrect</div>
                </div>
              </div>
            </div>

            {aiStats && (
              <div className="space-y-4 rounded-lg border border-blue-100 bg-blue-50 p-4">
                <div>
                  <h3 className="text-sm font-semibold text-blue-700 uppercase tracking-wide">AI Review</h3>
                  <p className="text-sm text-blue-800">LLM-generated evaluation and feedback.</p>
                </div>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div className="text-center">
                    <div className="text-3xl font-bold text-green-600">{aiStats.correct}</div>
                    <div className="text-sm text-blue-700">Correct</div>
                  </div>
                  <div className="text-center">
                    <div className="text-3xl font-bold text-[var(--warning)]">{aiStats.partial}</div>
                    <div className="text-sm text-blue-700">Partial</div>
                  </div>
                  <div className="text-center">
                    <div className="text-3xl font-bold text-red-600">{aiStats.incorrect}</div>
                    <div className="text-sm text-blue-700">Incorrect</div>
                  </div>
                </div>
              </div>
            )}

            <div className="space-y-4 rounded-lg border border-gray-200 bg-white p-4 md:col-span-2">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="text-center">
                  <div className="text-3xl font-bold">{minutes}m {seconds}s</div>
                  <div className="text-sm text-gray-600">Time Taken</div>
                </div>
                <div className="text-center">
                  <div className={`text-3xl font-bold ${timeRemaining > 0 ? 'text-blue-600' : 'text-gray-400'}`}>
                    {formatTimeRemaining(timeRemaining)}
                  </div>
                  <div className="text-sm text-gray-600">Time Remaining</div>
                </div>
                <div className="text-center">
                  <div className="text-3xl font-bold text-gray-800">{localStats.correct + localStats.partial + localStats.incorrect}</div>
                  <div className="text-sm text-gray-600">Questions Answered</div>
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </>
  )
}


