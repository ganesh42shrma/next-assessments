'use client'

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

interface Props {
  overallFeedback?: {
    userFeedback?: string
    hrSummary?: string
    strengths?: string[]
    weaknesses?: string[]
    recommendations?: string[]
    overallScore?: number
  }
  getScoreColor?: (score: number, max: number) => string
}

export default function OverallFeedbackCard({ overallFeedback, getScoreColor }: Props) {
  if (!overallFeedback) return null

  const defaultGetScoreColor = (score: number, max: number) => {
    const percentage = max > 0 ? (score / max) * 100 : 0
    if (percentage >= 80) return 'text-green-600'
    if (percentage >= 60) return 'text-yellow-600'
    return 'text-red-600'
  }

  const scoreColorFn = getScoreColor || defaultGetScoreColor

  return (
    <Card className="hr-card mb-8">
      <CardHeader className="hr-card-header">
        <CardTitle className="hr-text-primary">Candidate Assessment & Hiring Evaluation</CardTitle>
        <CardDescription className="hr-text-secondary">Comprehensive evaluation from a hiring perspective</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {/* HR Summary - Main assessment for hiring */}
          {overallFeedback.hrSummary && (
            <div className="mb-4">
              <h4 className="text-sm font-semibold mb-2 hr-text-primary">Overall Assessment:</h4>
              <p className="text-sm hr-text-primary leading-relaxed bg-white/50 p-4 rounded-md border-l-4" style={{ borderLeftColor: 'var(--hr-primary)' }}>
                {overallFeedback.hrSummary}
              </p>
            </div>
          )}
          
          {/* Overall Score if available */}
          {overallFeedback.overallScore !== undefined && (
            <div className="mb-4 p-3 bg-white/50 rounded-md border">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium hr-text-primary">Assessment Score:</span>
                <span className={`text-lg font-bold ${scoreColorFn(overallFeedback.overallScore, 100)}`}>
                  {overallFeedback.overallScore}%
                </span>
              </div>
            </div>
          )}
          
          {/* Key Strengths - Hiring perspective */}
          {overallFeedback.strengths && overallFeedback.strengths.length > 0 && (
            <div>
              <h4 className="text-sm font-semibold mb-2 hr-text-primary">Key Strengths & Competencies:</h4>
              <ul className="list-disc pl-5 text-sm hr-text-secondary space-y-1">
                {overallFeedback.strengths.map((s, i) => (
                  <li key={i}>{s}</li>
                ))}
              </ul>
            </div>
          )}
          
          {/* Areas of Concern - Hiring perspective */}
          {overallFeedback.weaknesses && overallFeedback.weaknesses.length > 0 && (
            <div>
              <h4 className="text-sm font-semibold mb-2 hr-text-primary">Areas of Concern & Development Needs:</h4>
              <ul className="list-disc pl-5 text-sm hr-text-secondary space-y-1">
                {overallFeedback.weaknesses.map((w, i) => (
                  <li key={i}>{w}</li>
                ))}
              </ul>
            </div>
          )}
          
          {/* Hiring Recommendations */}
          {overallFeedback.recommendations && overallFeedback.recommendations.length > 0 && (
            <div>
              <h4 className="text-sm font-semibold mb-2 hr-text-primary">Hiring Recommendations & Next Steps:</h4>
              <ul className="list-disc pl-5 text-sm hr-text-secondary space-y-1">
                {overallFeedback.recommendations.map((r, i) => (
                  <li key={i}>{r}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  )
}

