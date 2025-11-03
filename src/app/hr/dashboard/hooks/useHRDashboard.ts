'use client'

import { useCallback, useEffect, useState } from 'react'
import { useSession } from 'next-auth/react'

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

interface FiltersState {
  assignmentId: string
  userId: string
  status: string
  minScore: string
  maxScore: string
  startDate: string
  endDate: string
}

export function useHRDashboard() {
  const { data: session, status } = useSession()
  const [submissions, setSubmissions] = useState<Submission[]>([])
  const [stats, setStats] = useState<Stats | null>(null)
  const [initialLoading, setInitialLoading] = useState(true)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [filters, setFilters] = useState<FiltersState>({
    assignmentId: '',
    userId: '',
    status: '',
    minScore: '',
    maxScore: '',
    startDate: '',
    endDate: '',
  })

  const fetchSubmissions = useCallback(async (isInitial = false) => {
    try {
      if (isInitial) {
        setInitialLoading(true)
      } else {
        setLoading(true)
      }
      setError(null)
      const searchParams = new URLSearchParams()
      Object.entries(filters).forEach(([key, value]) => {
        if (value) searchParams.set(key, value as string)
      })
      searchParams.set('limit', '5')

      const response = await fetch(`/api/hr/submissions?${searchParams}`)
      if (!response.ok) {
        throw new Error('Failed to fetch submissions')
      }

      const data = await response.json()
      setSubmissions(data.submissions)
      setStats(data.stats)
    } catch (err) {
      // Keep original message for user feedback
      setError('Failed to load submissions')
      // Always log full error for debugging
       
      console.error('Error fetching submissions:', err)
    } finally {
      if (isInitial) {
        setInitialLoading(false)
      } else {
        setLoading(false)
      }
    }
  }, [filters])

  useEffect(() => {
    if (status === 'authenticated') {
      fetchSubmissions(true)
    }
  }, [status, fetchSubmissions])

  return {
    session,
    status,
    submissions,
    stats,
    loading,
    initialLoading,
    error,
    filters,
    setFilters,
    fetchSubmissions,
  }
}

export type { Submission, Stats }


