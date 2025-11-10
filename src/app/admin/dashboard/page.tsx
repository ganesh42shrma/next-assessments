'use client'

import { useRouter } from 'next/navigation'
import AnalyticsCharts from '@/components/AnalyticsCharts'
import LoadingView from '@/app/hr/dashboard/components/LoadingView'
import UnauthorizedView from '@/app/hr/dashboard/components/UnauthorizedView'
import { useAdminDashboard } from './hooks/useAdminDashboard'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Clock, FileText, Users, TrendingUp, Eye } from 'lucide-react'

export default function AdminDashboard() {
  const router = useRouter()
  const { status, assignments, stats, submissions, initialLoading, error } = useAdminDashboard()

  if (status === 'loading' || initialLoading) {
    return <LoadingView />
  }

  if (status === 'unauthenticated') {
    return <UnauthorizedView />
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active':
        return 'bg-green-100 text-green-800 border-green-200'
      case 'completed':
        return 'bg-blue-100 text-blue-800 border-blue-200'
      case 'draft':
        return 'bg-gray-100 text-gray-800 border-gray-200'
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200'
    }
  }

  const formatDuration = (minutes: number) => {
    if (minutes < 60) return `${minutes}m`
    const hours = Math.floor(minutes / 60)
    const mins = minutes % 60
    return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`
  }

  const handleViewSubmissions = (assignmentId: string) => {
    router.push(`/admin/submissions?assignmentId=${assignmentId}`)
  }

  return (
    <div className="container mx-auto px-4 py-6 sm:px-6">
      <div className="mb-6">
        <h1 className="text-2xl font-semibold">Analytics</h1>
        <p className="text-sm text-muted-foreground mt-1">High-level overview of assessments, questions, and candidate activity.</p>
      </div>
      {error && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-md">
          <p className="text-red-800">{error}</p>
        </div>
      )}
      {/* Assessments List Section */}
      <div>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <h2 className="text-2xl font-bold">Assessments</h2>
          <Button className="w-full sm:w-auto" onClick={() => router.push('/admin/assignments')}>
            View All Assignments
          </Button>
        </div>
        
        {assignments.length === 0 ? (
          <Card>
            <CardContent className="py-8 text-center">
              <p className="text-muted-foreground">No assessments found. Create your first assessment to get started.</p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {assignments.slice(0, 6).map((assignment) => (
              <Card 
                key={assignment._id} 
                className="hover:shadow-lg transition-shadow cursor-pointer"
                onClick={() => handleViewSubmissions(assignment._id)}
              >
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <CardTitle className="text-lg mb-2">{assignment.title}</CardTitle>
                      <CardDescription>
                        <Badge className={getStatusColor(assignment.status)}>
                          {assignment.status.toUpperCase()}
                        </Badge>
                      </CardDescription>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={(e) => {
                        e.stopPropagation()
                        handleViewSubmissions(assignment._id)
                      }}
                    >
                      <Eye className="w-4 h-4" />
                    </Button>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {assignment.description && (
                      <p className="text-sm text-muted-foreground line-clamp-2">
                        {assignment.description}
                      </p>
                    )}
                    <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
                      <div className="flex items-center gap-1">
                        <Clock className="w-4 h-4" />
                        {formatDuration(assignment.duration)}
                      </div>
                      <div className="flex items-center gap-1">
                        <FileText className="w-4 h-4" />
                        {assignment.questions.length} questions
                      </div>
                      <div className="flex items-center gap-1">
                        <Users className="w-4 h-4" />
                        {assignment.assignedTo.length} users
                      </div>
                    </div>
                    {assignment.submissionCount !== undefined && (
                      <div className="pt-2 border-t">
                        <div className="flex items-center justify-between text-sm">
                          <span className="text-muted-foreground">Submissions:</span>
                          <span className="font-semibold">{assignment.submissionCount}</span>
                        </div>
                        {assignment.submissionCount > 0 && assignment.averageScore !== undefined && (
                          <div className="flex items-center justify-between text-sm mt-1">
                            <span className="text-muted-foreground flex items-center gap-1">
                              <TrendingUp className="w-4 h-4" />
                              Avg Score:
                            </span>
                            <span className="font-semibold">{assignment.averageScore.toFixed(1)}</span>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
        
        {assignments.length > 6 && (
          <div className="mt-4 text-center">
            <Button variant="outline" className="w-full sm:w-auto" onClick={() => router.push('/admin/assignments')}>
              View All {assignments.length} Assessments
            </Button>
          </div>
        )}
      </div>

      {/* Charts Section */}
      {stats && (
        <div className="mt-8">
          <h2 className="text-2xl font-bold mb-4">Analytics</h2>
          <AnalyticsCharts stats={stats} submissions={submissions} />
        </div>
      )}
    </div>
  )
}


