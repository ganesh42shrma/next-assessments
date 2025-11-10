'use client'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar } from 'recharts'
import { useMemo } from 'react'
import type { SubmissionData, Question } from '../hooks/useSubmissionDetail'

interface Props {
  submission: SubmissionData
  questions: Question[]
  getScoreColor: (score: number, max: number) => string
}

export default function SubmissionCharts({ submission, questions, getScoreColor }: Props) {
  const questionMap = new Map(questions.map(q => [q._id, q]))

  // Question-by-question score breakdown
  const questionScoreData = useMemo(() => {
    return submission.responses.map((response, index) => {
      const question = questionMap.get(response.questionId)
      const maxScore = question?.maxScore || 0
      const score = response.score || 0
      const percentage = maxScore > 0 ? Math.round((score / maxScore) * 100) : 0
      
      return {
        name: `Q${index + 1}`,
        question: question?.prompt?.substring(0, 30) + '...' || `Question ${index + 1}`,
        score,
        maxScore,
        percentage,
        type: question?.type || 'unknown',
      }
    })
  }, [submission.responses, questionMap])

  // Question type performance
  const questionTypeData = useMemo(() => {
    const typeMap = new Map<string, { correct: number; total: number; totalScore: number; maxScore: number }>()
    
    submission.responses.forEach((response) => {
      const question = questionMap.get(response.questionId)
      if (!question) return
      
      const type = question.type
      const existing = typeMap.get(type) || { correct: 0, total: 0, totalScore: 0, maxScore: 0 }
      
      existing.total += 1
      existing.totalScore += response.score || 0
      existing.maxScore += question.maxScore
      if ((response.score || 0) >= question.maxScore) {
        existing.correct += 1
      }
      
      typeMap.set(type, existing)
    })
    
    return Array.from(typeMap.entries()).map(([type, data]) => ({
      type: type.toUpperCase(),
      correct: data.correct,
      total: data.total,
      avgScore: data.total > 0 ? Math.round((data.totalScore / data.maxScore) * 100) : 0,
      percentage: data.total > 0 ? Math.round((data.correct / data.total) * 100) : 0,
    }))
  }, [submission.responses, questionMap])

  // Score distribution (performance levels)
  const scoreDistributionData = useMemo(() => {
    const distribution = {
      excellent: 0, // 80-100%
      good: 0,      // 60-79%
      average: 0,   // 40-59%
      poor: 0,      // 0-39%
    }
    
    submission.responses.forEach((response) => {
      const question = questionMap.get(response.questionId)
      if (!question) return
      
      const maxScore = question.maxScore || 1
      const score = response.score || 0
      const percentage = Math.round((score / maxScore) * 100)
      
      if (percentage >= 80) distribution.excellent++
      else if (percentage >= 60) distribution.good++
      else if (percentage >= 40) distribution.average++
      else distribution.poor++
    })
    
    return [
      { name: 'Excellent (80-100%)', value: distribution.excellent, color: '#22c55e' },
      { name: 'Good (60-79%)', value: distribution.good, color: '#3b82f6' },
      { name: 'Average (40-59%)', value: distribution.average, color: '#f59e0b' },
      { name: 'Poor (0-39%)', value: distribution.poor, color: '#ef4444' },
    ]
  }, [submission.responses, questionMap])

  // AI Feedback insights summary
  const aiFeedbackData = useMemo(() => {
    const insights = {
      correct: 0,
      partiallyCorrect: 0,
      incorrect: 0,
      withFeedback: 0,
    }
    
    submission.responses.forEach((response) => {
      if (response.aiFeedback) {
        insights.withFeedback++
        const correctness = response.aiFeedback.correctness
        if (correctness === 'Correct') insights.correct++
        else if (correctness === 'Partially Correct') insights.partiallyCorrect++
        else insights.incorrect++
      }
    })
    
    return [
      { name: 'Correct', value: insights.correct, color: '#22c55e' },
      { name: 'Partially Correct', value: insights.partiallyCorrect, color: '#f59e0b' },
      { name: 'Incorrect', value: insights.incorrect, color: '#ef4444' },
    ].filter(item => item.value > 0)
  }, [submission.responses])

  // Radar chart data for overall performance
  const radarData = useMemo(() => {
    const questionTypes = Array.from(new Set(questions.map(q => q.type)))
    
    return questionTypes.map(type => {
      const typeQuestions = questions.filter(q => q.type === type)
      const typeResponses = submission.responses.filter(r => {
        const q = questionMap.get(r.questionId)
        return q?.type === type
      })
      
      let totalScore = 0
      let maxScore = 0
      typeResponses.forEach(response => {
        const question = questionMap.get(response.questionId)
        if (question) {
          totalScore += response.score || 0
          maxScore += question.maxScore
        }
      })
      
      const percentage = maxScore > 0 ? Math.round((totalScore / maxScore) * 100) : 0
      
      return {
        subject: type.toUpperCase(),
        score: percentage,
        fullMark: 100,
      }
    })
  }, [submission.responses, questions, questionMap])

  const tooltipStyle = {
    backgroundColor: 'var(--card)',
    border: '1px solid var(--border)',
    borderRadius: '6px',
    padding: '8px',
    color: 'var(--foreground)',
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
      {/* Question-by-Question Score Breakdown */}
      <Card className="hr-card">
        <CardHeader className="hr-card-header">
          <CardTitle className="hr-text-primary">Question-by-Question Performance</CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={questionScoreData} margin={{ top: 5, right: 5, left: 5, bottom: 60 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--muted)" />
              <XAxis
                dataKey="name"
                stroke="var(--muted-foreground)"
                fontSize={11}
                tick={{ fill: 'var(--muted-foreground)' }}
                angle={-45}
                textAnchor="end"
                height={80}
              />
              <YAxis
                stroke="var(--muted-foreground)"
                fontSize={11}
                tick={{ fill: 'var(--muted-foreground)' }}
                domain={[0, 100]}
                label={{ value: 'Score %', angle: -90, position: 'insideLeft', style: { fill: 'var(--muted-foreground)' } }}
              />
              <Tooltip
                contentStyle={tooltipStyle}
                formatter={(value: any) => [`${value}%`, 'Score']}
                labelFormatter={(label, payload) => {
                  const data = payload?.[0]?.payload
                  return data ? `${data.name}: ${data.question}` : label
                }}
              />
              <Bar dataKey="percentage" fill="var(--hr-primary)" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Question Type Performance */}
      <Card className="hr-card">
        <CardHeader className="hr-card-header">
          <CardTitle className="hr-text-primary">Performance by Question Type</CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={questionTypeData} margin={{ top: 5, right: 5, left: 5, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--muted)" />
              <XAxis
                dataKey="type"
                stroke="var(--muted-foreground)"
                fontSize={11}
                tick={{ fill: 'var(--muted-foreground)' }}
              />
              <YAxis
                stroke="var(--muted-foreground)"
                fontSize={11}
                tick={{ fill: 'var(--muted-foreground)' }}
                domain={[0, 100]}
                label={{ value: 'Avg Score %', angle: -90, position: 'insideLeft', style: { fill: 'var(--muted-foreground)' } }}
              />
              <Tooltip
                contentStyle={tooltipStyle}
                formatter={(value: any, name: string) => {
                  if (name === 'avgScore') return [`${value}%`, 'Average Score']
                  if (name === 'percentage') return [`${value}%`, 'Correct Rate']
                  return [value, name]
                }}
                labelFormatter={(label) => `Type: ${label}`}
              />
              <Bar dataKey="avgScore" fill="var(--hr-primary)" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
          <div className="mt-4 text-xs hr-text-secondary space-y-1">
            {questionTypeData.map((item, idx) => (
              <div key={idx} className="flex justify-between">
                <span>{item.type}:</span>
                <span>{item.correct}/{item.total} correct ({item.percentage}%)</span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Score Distribution */}
      <Card className="hr-card">
        <CardHeader className="hr-card-header">
          <CardTitle className="hr-text-primary">Score Distribution</CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={scoreDistributionData}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={(props: any) => {
                  const { name, value, percent } = props
                  return (value as number) > 0 ? `${name}: ${value} (${((percent || 0) * 100).toFixed(0)}%)` : ''
                }}
                outerRadius={100}
                fill="var(--muted)"
                dataKey="value"
              >
                {scoreDistributionData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip contentStyle={tooltipStyle} />
            </PieChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* AI Feedback Summary */}
      {aiFeedbackData.length > 0 && (
        <Card className="hr-card">
          <CardHeader className="hr-card-header">
            <CardTitle className="hr-text-primary">AI Evaluation Summary</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={aiFeedbackData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={(props: any) => {
                    const { name, value, percent } = props
                    return `${name}: ${value} (${((percent || 0) * 100).toFixed(0)}%)`
                  }}
                  outerRadius={100}
                  fill="var(--muted)"
                  dataKey="value"
                >
                  {aiFeedbackData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip contentStyle={tooltipStyle} />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}

      {/* Performance Radar Chart (if multiple question types) */}
      {radarData.length > 2 && (
        <Card className="hr-card lg:col-span-2">
          <CardHeader className="hr-card-header">
            <CardTitle className="hr-text-primary">Performance Across Question Types</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <RadarChart data={radarData}>
                <PolarGrid stroke="var(--muted)" />
                <PolarAngleAxis 
                  dataKey="subject" 
                  tick={{ fill: 'var(--muted-foreground)', fontSize: 11 }}
                />
                <PolarRadiusAxis 
                  angle={90} 
                  domain={[0, 100]}
                  tick={{ fill: 'var(--muted-foreground)', fontSize: 10 }}
                />
                <Radar
                  name="Performance"
                  dataKey="score"
                  stroke="var(--hr-primary)"
                  fill="var(--hr-primary)"
                  fillOpacity={0.6}
                />
                <Tooltip contentStyle={tooltipStyle} formatter={(value: any) => [`${value}%`, 'Score']} />
              </RadarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}
    </div>
  )
}

