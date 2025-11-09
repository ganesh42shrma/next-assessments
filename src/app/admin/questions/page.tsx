'use client'

import QuestionForm from '@/components/QuestionForm'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import QuestionsHeader from './components/QuestionsHeader'
import TypeTabs from './components/TypeTabs'
import PaginationBar from './components/PaginationBar'
import { useAdminQuestions } from './hooks/useAdminQuestions'

export default function QuestionsPage() {
  const {
    state,
    isFormOpen,
    setIsFormOpen,
    editingQuestion,
    setEditingQuestion,
    fetching,
    handleFilterChange,
    handleEdit,
    handleDuplicate,
    refetchPage,
    goPrev,
    goNext,
  } = useAdminQuestions()

  const currentTab = (state.filters.type as string | null) ?? 'all'

  return (
    <div>
      <div className="pb-3">
        <QuestionsHeader fetching={fetching} onRefresh={refetchPage} />
      </div>
      <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingQuestion ? 'Edit Question' : 'Create New Question'}
            </DialogTitle>
          </DialogHeader>
          <QuestionForm
            question={editingQuestion}
            onSuccess={() => {
              setIsFormOpen(false)
              setEditingQuestion(null)
              refetchPage()
            }}
            onCancel={() => {
              setIsFormOpen(false)
              setEditingQuestion(null)
            }}
          />
        </DialogContent>
      </Dialog>

      {state.error && (
        <div className="mb-4 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-md">
          <p className="text-red-800 dark:text-red-200">{state.error}</p>
        </div>
      )}

      <TypeTabs
        currentTab={currentTab}
        questions={state.questions}
        loading={state.loading}
        isFetching={state.isFetching}
        allTotal={state.allTotal}
        pagination={state.pagination}
        onTabChange={handleFilterChange}
        onEdit={handleEdit}
        onDuplicate={handleDuplicate}
        stickyTabs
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
