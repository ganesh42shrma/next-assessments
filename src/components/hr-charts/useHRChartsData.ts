'use client'

import { useMemo } from 'react'
import { CREAM_DARK, tooltipStyle } from './config'

interface HRChartsProps {
  stats: {
    totalSubmissions: number
    averageScore: number
    maxScore: number
    minScore: number
    submittedCount: number
  }
  submissions: Array<{
    _id: string
    totalScore: number
    maxTotalScore: number
    submittedAt?: string
    user: { name: string; email: string }
    assignment: { title: string; duration: number }
  }>
}

export function useHRChartsData({ stats, submissions }: HRChartsProps) {
  const scoreData = useMemo(() => {
    const distribution = submissions.reduce((acc, s) => {
      const percentage = Math.round((s.totalScore / s.maxTotalScore) * 100)
      const range = Math.floor(percentage / 20) * 20
      const key = `${range}-${range + 19}%`
      acc[key] = (acc[key] || 0) + 1
      return acc
    }, {} as Record<string, number>)
    return Object.entries(distribution).map(([range, count]) => ({ range, count, percentage: Math.round((count / submissions.length) * 100) }))
  }, [submissions])

  const statusData = useMemo(() => (
    [
      { name: 'Submitted', value: stats.submittedCount, color: 'var(--primary)' },
      { name: 'Draft', value: stats.totalSubmissions - stats.submittedCount, color: CREAM_DARK },
    ]
  ), [stats])

  const assignmentData = useMemo(() => {
    return submissions.reduce((acc, s) => {
      const assignment = s.assignment.title
      const existing = acc.find(item => item.assignment === assignment)
      if (existing) {
        existing.submissions += 1
        existing.avgScore = (existing.avgScore + s.totalScore) / 2
      } else {
        acc.push({ assignment, submissions: 1, avgScore: s.totalScore })
      }
      return acc
    }, [] as Array<{ assignment: string; submissions: number; avgScore: number }>)
  }, [submissions])

  const monthlyData = useMemo(() => {
    return submissions
      .filter(s => s.submittedAt)
      .reduce((acc, s) => {
        const date = new Date(s.submittedAt!)
        const month = date.toLocaleDateString('en-US', { month: 'short' })
        const existing = acc.find(item => item.month === month)
        if (existing) {
          existing.submissions += 1
          existing.avgScore = (existing.avgScore + s.totalScore) / 2
        } else {
          acc.push({ month, submissions: 1, avgScore: s.totalScore })
        }
        return acc
      }, [] as Array<{ month: string; submissions: number; avgScore: number }>)
  }, [submissions])

  const scoreVsTimeData = useMemo(() => (
    submissions.filter(s => s.submittedAt).map(s => ({
      score: s.totalScore,
      maxScore: s.maxTotalScore,
      percentage: Math.round((s.totalScore / s.maxTotalScore) * 100),
      date: new Date(s.submittedAt!).getTime(),
    }))
  ), [submissions])

  return { scoreData, statusData, assignmentData, monthlyData, scoreVsTimeData, tooltipStyle }
}


