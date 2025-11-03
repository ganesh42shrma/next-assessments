'use client'

import AssignmentsHeader from './components/AssignmentsHeader'
import TypeTabs from './components/TypeTabs'
import PaginationBar from './components/PaginationBar'
import { useAdminAssignments } from './hooks/useAdminAssignments'

export default function AssignmentsPage() {
  const {
    state,
    fetching,
    handleFilterChange,
    handleEdit,
    handleActivate,
    handleDelete,
    goPrev,
    goNext,
    formatDuration,
    getStatusColor,
  } = useAdminAssignments()

  const currentTab = (state.filters.status as string | null) ?? 'all'

  return (
    <div className="container mx-auto p-6">
      <AssignmentsHeader fetching={fetching} />

      {state.error && (
        <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-md">
          <p className="text-red-800">{state.error}</p>
        </div>
      )}

      <TypeTabs
        currentTab={currentTab}
        assignments={state.assignments}
        loading={state.loading}
        isFetching={state.isFetching}
        allTotal={state.allTotal}
        pagination={state.pagination}
        onTabChange={handleFilterChange}
        fetching={fetching}
        getStatusColor={getStatusColor}
        formatDuration={formatDuration}
        onActivate={handleActivate}
        onEdit={handleEdit}
        onDelete={handleDelete}
      />

      <PaginationBar
        page={state.pagination.page}
        pages={state.pagination.pages}
        fetching={fetching}
        onPrev={goPrev}
        onNext={goNext}
      />
    </div>
  )
}
