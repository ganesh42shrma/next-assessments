'use client'

import { useEffect, useState } from 'react'
import { useSession } from 'next-auth/react'
import { useAppDispatch, useAppSelector } from '@/store/hooks'
import { fetchAssignments } from '@/store/slices/assignmentSlice'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Clock, FileText, Play, CheckCircle, AlertCircle, Timer } from 'lucide-react'
import Link from 'next/link'

export default function UserDashboard() {
  const { data: session, status } = useSession()
  const dispatch = useAppDispatch()
  const { assignments, loading, error } = useAppSelector(state => state.assignments)
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    if (status === 'authenticated') {
      dispatch(fetchAssignments({ page: 1, limit: 20 }))
    }
  }, [dispatch, status])

  useEffect(() => {
    const interval = setInterval(() => {
      setNow(Date.now())
    }, 1000)

    return () => clearInterval(interval)
  }, [])

  if (status === 'loading') {
    return (
      <div className="container mx-auto px-4 py-6 sm:px-6">
        <div className="flex items-center justify-center h-64">
          <div className="text-lg">Loading...</div>
        </div>
      </div>
    )
  }

  if (status === 'unauthenticated') {
    return (
      <div className="container mx-auto px-4 py-6 sm:px-6">
        <div className="text-center">
          <h1 className="text-2xl font-bold mb-4">Please log in to view your assessments</h1>
          <Link href="/login">
            <Button>Login</Button>
          </Link>
        </div>
      </div>
    )
  }

  const getAssignmentStatus = (assignment: any) => {
    const expiresAt = assignment.expiresAt ? new Date(assignment.expiresAt).getTime() : null

    // Check if user has submitted this assignment
    if (assignment.userSubmission?.submittedAt) {
      return { status: 'completed', label: 'Completed', color: 'bg-blue-100 text-blue-800', submissionId: assignment.userSubmission._id }
    }
    
    if (expiresAt && expiresAt <= now) {
      return { status: 'expired', label: 'Expired', color: 'bg-red-100 text-red-800' }
    }

    if (assignment.status === 'draft') {
      return { status: 'draft', label: 'Not Available', color: 'bg-gray-100 text-gray-800' }
    }
    
    if (assignment.status === 'completed') {
      return { status: 'completed', label: 'Completed', color: 'bg-blue-100 text-blue-800' }
    }
    
    return { status: 'active', label: 'Available', color: 'bg-green-100 text-green-800' }
  }

  const formatDuration = (minutes: number) => {
    const hours = Math.floor(minutes / 60)
    const mins = minutes % 60
    if (hours > 0) {
      return `${hours}h ${mins}m`
    }
    return `${mins}m`
  }

  const formatDate = (date: string | Date) => {
    return new Date(date).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    })
  }

  const formatTimeRemaining = (milliseconds: number) => {
    if (milliseconds <= 0) {
      return 'Expired'
    }

    const totalSeconds = Math.floor(milliseconds / 1000)
    const hours = Math.floor(totalSeconds / 3600)
    const minutes = Math.floor((totalSeconds % 3600) / 60)
    const seconds = totalSeconds % 60

    if (hours > 0) {
      return `${hours}h ${minutes}m ${seconds}s`
    }
    if (minutes > 0) {
      return `${minutes}m ${seconds}s`
    }
    return `${seconds}s`
  }

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-6 sm:px-6">
        <div className="flex items-center justify-center h-64">
          <div className="text-lg">Loading your assessments...</div>
        </div>
      </div>
    )
  }

  return (
    <div className="container mx-auto px-4 py-6 sm:px-6">
      <div className="mb-8">
        <h1 className="text-3xl font-bold">My Assessments</h1>
        <p className="text-gray-600">View and take your assigned assessments</p>
      </div>

      {error && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-md">
          <p className="text-red-800">{error}</p>
        </div>
      )}

      <div className="grid gap-6">
        {assignments.length === 0 ? (
          <Card>
            <CardContent className="text-center py-12">
              <FileText className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No assessments assigned</h3>
              <p className="text-gray-600">You don&apos;t have any assessments assigned at the moment.</p>
            </CardContent>
          </Card>
        ) : (
          assignments.map((assignment) => {
            const assignmentStatus = getAssignmentStatus(assignment)
            const expiresAt = assignment.expiresAt ? new Date(assignment.expiresAt).getTime() : null
            const timeRemaining = expiresAt ? expiresAt - now : null
            const isExpired = expiresAt ? timeRemaining !== null && timeRemaining <= 0 : false
            const isAvailable = assignmentStatus.status === 'active'
            const isCompleted = assignmentStatus.status === 'completed'

            return (
              <Card key={assignment._id} className="hover:shadow-md transition-shadow">
                <CardHeader>
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="flex-1">
                      <CardTitle className="text-xl">{assignment.title}</CardTitle>
                      {assignment.description && (
                        <CardDescription className="mt-2">
                          {assignment.description}
                        </CardDescription>
                      )}
                    </div>
                    <Badge className={`self-start whitespace-nowrap ${assignmentStatus.color}`}>
                      {assignmentStatus.label}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                    <div className="flex items-center gap-2 text-sm text-gray-600">
                      <Clock className="w-4 h-4" />
                      <span>{formatDuration(assignment.duration)}</span>
                    </div>
                    <div className="flex items-center gap-2 text-sm text-gray-600">
                      <FileText className="w-4 h-4" />
                      <span>{assignment.questions.length} questions</span>
                    </div>
                  </div>

                  {assignment.expiresAt && (
                    <div className="mb-4 rounded-md border border-border bg-muted p-3">
                      <div className="flex items-center gap-2 text-sm text-[var(--warning)]">
                        <AlertCircle className="w-4 h-4" />
                        <span>
                          {isExpired ? 'Expired on' : 'Expires'}: {formatDate(assignment.expiresAt)}
                        </span>
                      </div>
                      {assignmentStatus.status === 'active' && !isExpired && timeRemaining !== null && (
                        <div className="mt-2 flex items-center gap-2 text-sm font-medium text-emerald-600">
                          <Timer className="h-4 w-4" />
                          <span>Time remaining: {formatTimeRemaining(timeRemaining)}</span>
                        </div>
                      )}
                    </div>
                  )}

                  <div className="flex flex-wrap gap-3">
                    {isAvailable && !isExpired ? (
                      <Link href={`/assessments/${assignment._id}`}>
                        <Button className="w-full sm:w-auto">
                          <Play className="w-4 h-4 mr-2" />
                          Start Assessment
                        </Button>
                      </Link>
                    ) : isCompleted ? (
                      // Only show "View Results" if results are published
                      (assignment as any).userSubmission?.resultsPublished ? (
                        <Link href={`/results/${assignmentStatus.submissionId || assignment._id}`}>
                          <Button variant="outline" className="w-full sm:w-auto">
                            <CheckCircle className="w-4 h-4 mr-2" />
                            View Results
                          </Button>
                        </Link>
                      ) : (
                        <Button disabled variant="outline" className="w-full sm:w-auto">
                          Results Pending
                        </Button>
                      )
                    ) : isExpired ? (
                      <Button disabled variant="outline" className="w-full sm:w-auto">
                        Expired
                      </Button>
                    ) : (
                      <Button disabled variant="outline" className="w-full sm:w-auto">
                        Not Available
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            )
          })
        )}
      </div>
    </div>
  )
}
