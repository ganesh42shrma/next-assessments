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
      {error && (
        <div className="mb-6 p-4 rounded-md" style={{ backgroundColor: 'var(--hr-peach-light)', borderColor: 'var(--hr-peach-dark)' }}>
          <p className="hr-text-primary">{error}</p>
        </div>
      )}
      {stats && <AnalyticsCharts stats={stats} submissions={submissions} />}
    </div>
  )
}
