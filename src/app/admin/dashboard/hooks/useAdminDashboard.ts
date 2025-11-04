'use client'

import { useEffect, useState, useCallback } from 'react'
import { useSession } from 'next-auth/react'
import { useAppDispatch, useAppSelector } from '@/store/hooks'
import { fetchAssignments } from '@/store/slices/assignmentSlice'

interface AssignmentWithStats {
  _id: string
  title: string
  description?: string
  status: 'draft' | 'active' | 'completed'
  duration: number
  questions: Array<{ _id: string; prompt: string; type: string; maxScore: number }>
  assignedTo: Array<{ _id: string; name: string; email: string }>
  createdAt: string
  submissionCount?: number
  averageScore?: number
}

interface Submission {
  _id: string
  totalScore: number
  maxTotalScore: number
  submittedAt?: string
  user: {
    _id: string
    name: string
    email: string
  }
  assignment: {
    _id: string
    title: string
    duration: number
  }
}

interface Stats {
  totalSubmissions: number
  averageScore: number
  maxScore: number
  minScore: number
  submittedCount: number
}

export function useAdminDashboard() {
  const { data: session, status } = useSession()
  const dispatch = useAppDispatch()
  const assignmentState = useAppSelector(s => s.assignments)
  const [submissions, setSubmissions] = useState<Submission[]>([])
  const [stats, setStats] = useState<Stats | null>(null)
  const [assignmentsWithStats, setAssignmentsWithStats] = useState<AssignmentWithStats[]>([])
  const [initialLoading, setInitialLoading] = useState(true)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Fetch assignments
  useEffect(() => {
    if (status === 'authenticated') {
      dispatch(fetchAssignments({ page: 1, limit: 100 })) // Get all for dashboard
    }
  }, [dispatch, status])

  // Fetch submissions and stats, then enrich assignments with stats
  const fetchDashboardData = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)

      // Fetch submissions for stats
      const submissionsResponse = await fetch('/api/hr/submissions?limit=1000')
      if (!submissionsResponse.ok) {
        throw new Error('Failed to fetch submissions')
      }
      const submissionsData = await submissionsResponse.json()
      const submissionsList = submissionsData.submissions || []
      setSubmissions(submissionsList)
      setStats(submissionsData.stats || {
        totalSubmissions: 0,
        averageScore: 0,
        maxScore: 0,
        minScore: 0,
        submittedCount: 0,
      })

      // Enrich assignments with submission stats
      if (assignmentState.assignments.length > 0) {
        const enriched = assignmentState.assignments.map((assignment: any) => {
          const assignmentSubmissions = submissionsList.filter(
            (s: Submission) => s.assignment && (s.assignment._id === assignment._id || (typeof s.assignment === 'object' && s.assignment._id === assignment._id))
          )
          const submittedCount = assignmentSubmissions.length
          const averageScore = submittedCount > 0
            ? assignmentSubmissions.reduce((sum: number, s: Submission) => sum + s.totalScore, 0) / submittedCount
            : 0

          return {
            ...assignment,
            submissionCount: submittedCount,
            averageScore: Math.round(averageScore * 100) / 100,
          }
        })
        setAssignmentsWithStats(enriched)
      } else {
        // If no assignments yet, still set empty array
        setAssignmentsWithStats([])
      }
    } catch (err) {
      console.error('Error fetching dashboard data:', err)
      setError('Failed to load dashboard data')
      // Set empty arrays on error
      setAssignmentsWithStats([])
      setSubmissions([])
    } finally {
      setLoading(false)
      setInitialLoading(false)
    }
  }, [assignmentState.assignments])

  useEffect(() => {
    if (status === 'authenticated') {
      if (assignmentState.assignments.length > 0) {
        fetchDashboardData()
      } else if (!assignmentState.loading && !assignmentState.isFetching) {
        // If assignments are loaded but empty, still fetch submissions for stats
        fetchDashboardData()
      }
    }
  }, [status, assignmentState.assignments.length, assignmentState.loading, assignmentState.isFetching, fetchDashboardData])

  return {
    session,
    status,
    assignments: assignmentsWithStats,
    submissions,
    stats,
    loading: loading || assignmentState.loading,
    initialLoading: initialLoading || assignmentState.loading,
    error: error || assignmentState.error,
  }
}

