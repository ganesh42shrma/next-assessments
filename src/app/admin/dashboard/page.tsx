'use client'

import AnalyticsCharts from '@/components/AnalyticsCharts'
import LoadingView from '@/app/hr/dashboard/components/LoadingView'
import UnauthorizedView from '@/app/hr/dashboard/components/UnauthorizedView'
import { useHRDashboard } from '@/app/hr/dashboard/hooks/useHRDashboard'

export default function AdminDashboard() {
  const { status, stats, submissions, initialLoading, error } = useHRDashboard()

  if (status === 'loading' || initialLoading) {
    return <LoadingView />
  }

  if (status === 'unauthenticated') {
    return <UnauthorizedView />
  }

  return (
    <div className="container mx-auto p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-semibold">Analytics</h1>
        <p className="text-sm text-muted-foreground mt-1">High-level overview of assessments, questions, and candidate activity.</p>
      </div>
      {error && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-md">
          <p className="text-red-800">{error}</p>
        </div>
      )}
      {stats && <AnalyticsCharts stats={stats} submissions={submissions} />}
    </div>
  )
}


