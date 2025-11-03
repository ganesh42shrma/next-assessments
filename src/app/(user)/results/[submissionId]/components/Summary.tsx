'use client'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

interface Props {
  numCorrect: number
  numPartial: number
  numIncorrect: number
  minutes: number
  seconds: number
}

export default function Summary({ numCorrect, numPartial, numIncorrect, minutes, seconds }: Props) {
  return (
    <Card className="mb-8">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">Assessment Summary</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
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
        </div>
      </CardContent>
    </Card>
  )
}


