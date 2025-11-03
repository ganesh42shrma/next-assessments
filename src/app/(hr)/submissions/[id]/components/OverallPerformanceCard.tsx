'use client'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { CheckCircle, AlertTriangle, XCircle } from 'lucide-react'

interface Props {
  totalScore: number
  maxTotalScore: number
}

function ScoreIcon({ total, max }: { total: number; max: number }) {
  const percentage = max > 0 ? Math.round((total / max) * 100) : 0
  if (percentage >= 80) return <CheckCircle className="w-5 h-5 text-green-600" />
  if (percentage >= 60) return <AlertTriangle className="w-5 h-5 text-[var(--warning)]" />
  return <XCircle className="w-5 h-5 text-red-600" />
}

export default function OverallPerformanceCard({ totalScore, maxTotalScore }: Props) {
  const percentage = maxTotalScore > 0 ? Math.round((totalScore / maxTotalScore) * 100) : 0

  return (
    <Card className="hr-card">
      <CardHeader className="hr-card-header">
        <CardTitle className="flex items-center gap-2 hr-text-primary">
          <ScoreIcon total={totalScore} max={maxTotalScore} />
          Overall Performance
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 gap-4">
          <div className="text-center">
            <div className="text-3xl font-bold text-[var(--black)]">
              {totalScore}/{maxTotalScore}
            </div>
            <div className="text-sm hr-text-secondary">Total Points</div>
          </div>
          <div className="text-center">
            <div className="text-3xl font-bold text-[var(--black)]">{percentage}%</div>
            <div className="text-sm hr-text-secondary">Percentage</div>
          </div>
        </div>
        <div className="mt-4">
          <div className="hr-progress rounded-full h-3 mb-2 overflow-hidden">
            <div className="hr-progress-fill h-full transition-all duration-300" style={{ width: `${percentage}%` }} />
          </div>
          <div className="text-sm hr-text-secondary text-center">
            {percentage >= 80 ? 'Excellent' : percentage >= 60 ? 'Good' : 'Needs Improvement'}
          </div>
        </div>
      </CardContent>
    </Card>
  )
}


