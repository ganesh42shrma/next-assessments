'use client'

import { useEffect, useState } from 'react'
import { useAppDispatch, useAppSelector } from '@/store/hooks'
import { fetchQuestions, setFilter } from '@/store/slices/questionSlice'

export function useAdminQuestions() {
  const dispatch = useAppDispatch()
  const state = useAppSelector(s => s.questions)
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [editingQuestion, setEditingQuestion] = useState<any>(null)
  const fetching = state.loading || state.isFetching

  useEffect(() => {
    dispatch(fetchQuestions({ page: 1, limit: 10 }))
  }, [dispatch])

  const handleFilterChange = (type: string | null) => {
    dispatch(setFilter({ type }))
    dispatch(fetchQuestions({ page: 1, limit: 10, type: type || undefined }))
  }

  const handleEdit = (question: any) => {
    setEditingQuestion(question)
    setIsFormOpen(true)
  }

  const handleDuplicate = (question: any) => {
    const duplicatedQuestion = { ...question, prompt: `${question.prompt} (Copy)` }
    setEditingQuestion(duplicatedQuestion)
    setIsFormOpen(true)
  }

  const refetchPage = () => {
    dispatch(fetchQuestions({ page: state.pagination.page, limit: state.pagination.limit, type: state.filters.type || undefined }))
  }

  const goPrev = () => {
    if (state.pagination.page > 1 && !fetching) {
      dispatch(fetchQuestions({ page: state.pagination.page - 1, limit: state.pagination.limit, type: state.filters.type || undefined }))
    }
  }

  const goNext = () => {
    if (state.pagination.page < state.pagination.pages && !fetching) {
      dispatch(fetchQuestions({ page: state.pagination.page + 1, limit: state.pagination.limit, type: state.filters.type || undefined }))
    }
  }

  return {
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
  }
}


