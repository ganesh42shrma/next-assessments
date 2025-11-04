'use client'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { AlertTriangle, XCircle } from 'lucide-react'

interface Props {
  numCorrect: number
  numPartial: number
  numIncorrect: number
  minutes: number
  seconds: number
  proctoringViolations?: number
  submissionReason?: string
  timeRemaining?: number
}

export default function Summary({ 
  numCorrect, 
  numPartial, 
  numIncorrect, 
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
          <div className="grid grid-cols-1 md:grid-cols-5 gap-6">
            <div className="text-center">
              <div className="text-4xl font-bold text-green-600">{numCorrect}</div>
              <div className="text-sm text-gray-600">Correct</div>
            </div>
            <div className="text-center">
              <div className="text-4xl font-bold text-[var(--warning)]">{numPartial}</div>
              <div className="text-sm text-gray-600">Partially Correct</div>
            </div>
            <div className="text-center">
              <div className="text-4xl font-bold text-red-600">{numIncorrect}</div>
              <div className="text-sm text-gray-600">Incorrect</div>
            </div>
            <div className="text-center">
              <div className="text-4xl font-bold">{minutes}m {seconds}s</div>
              <div className="text-sm text-gray-600">Time Taken</div>
            </div>
            <div className="text-center">
              <div className={`text-4xl font-bold ${timeRemaining > 0 ? 'text-blue-600' : 'text-gray-400'}`}>
                {formatTimeRemaining(timeRemaining)}
              </div>
              <div className="text-sm text-gray-600">Time Remaining</div>
            </div>
          </div>
        </CardContent>
      </Card>
    </>
  )
}


