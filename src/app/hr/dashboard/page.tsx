'use client'

import AnalyticsCharts from '@/components/AnalyticsCharts'
import LoadingView from './components/LoadingView'
import UnauthorizedView from './components/UnauthorizedView'
import { useHRDashboard } from './hooks/useHRDashboard'

export default function HRDashboard() {
  const { status, stats, submissions, initialLoading, error } = useHRDashboard()

  if (status === 'loading' || initialLoading) {
    return <LoadingView />
  }

  if (status === 'unauthenticated') {
    return <UnauthorizedView />
  }

  return (
    <div className="hr-theme">
      <div className="px-4 pt-6 pb-4 sm:px-6">
        <h1 className="text-2xl font-semibold hr-text-primary">Analytics</h1>
        <p className="text-sm hr-text-secondary mt-1">Track pipeline health, submissions, and outcomes across roles.</p>
      </div>
      {error && (
        <div className="mx-4 sm:mx-6 mb-6 p-4 rounded-md" style={{ backgroundColor: 'var(--hr-peach-light)', borderColor: 'var(--hr-peach-dark)' }}>
          <p className="hr-text-primary">{error}</p>
        </div>
      )}
      {stats && (
        <div className="px-4 pb-6 sm:px-6">
          <AnalyticsCharts stats={stats} submissions={submissions} />
        </div>
      )}
    </div>
  )
}
