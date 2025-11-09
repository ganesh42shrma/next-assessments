'use client'

import AssignmentsHeader from './components/AssignmentsHeader'
import TypeTabs from './components/TypeTabs'
import PaginationBar from './components/PaginationBar'
import { useAdminAssignments } from './hooks/useAdminAssignments'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import AssignmentForm from '@/components/AssignmentForm'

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
    isFormOpen,
    setIsFormOpen,
    editingAssignment,
    refetchPage,
  } = useAdminAssignments()

  const currentTab = (state.filters.status as string | null) ?? 'all'

  return (
    <div>
      <div className="pb-3">
        <AssignmentsHeader fetching={fetching} />
      </div>

      {state.error && (
        <div className="mb-4 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-md">
          <p className="text-red-800 dark:text-red-200">{state.error}</p>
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
        stickyTabs
      />

      <PaginationBar
        page={state.pagination.page}
        pages={state.pagination.pages}
        fetching={fetching}
        onPrev={goPrev}
        onNext={goNext}
      />

      <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
        <DialogContent className="max-w-4xl w-[95vw] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingAssignment ? 'Edit Assignment' : 'Create Assignment'}</DialogTitle>
          </DialogHeader>
          <AssignmentForm
            assignment={editingAssignment || undefined}
            onCancel={() => setIsFormOpen(false)}
            onSuccess={() => { setIsFormOpen(false); refetchPage() }}
          />
        </DialogContent>
      </Dialog>
    </div>
  )
}
