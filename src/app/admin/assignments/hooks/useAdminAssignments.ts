'use client'

import { useEffect, useState } from 'react'
import { useAppDispatch, useAppSelector } from '@/store/hooks'
import { fetchAssignments, setFilter, activateAssignment, deleteAssignment } from '@/store/slices/assignmentSlice'

export function useAdminAssignments() {
  const dispatch = useAppDispatch()
  const state = useAppSelector(s => s.assignments)
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [editingAssignment, setEditingAssignment] = useState<any>(null)
  const fetching = state.loading || state.isFetching

  useEffect(() => {
    dispatch(fetchAssignments({ page: 1, limit: 10 }))
  }, [dispatch])

  const handleFilterChange = (status: string | null) => {
    dispatch(setFilter({ status }))
    dispatch(fetchAssignments({ page: 1, limit: 10, status: status || undefined }))
  }

  const handleEdit = (assignment: any) => {
    setEditingAssignment(assignment)
    setIsFormOpen(true)
  }

  const handleActivate = async (assignmentId: string) => {
    if (confirm('Are you sure you want to activate this assignment? This will send invitation emails to all assigned users.')) {
      try {
        await dispatch(activateAssignment(assignmentId)).unwrap()
        refetchPage()
      } catch (err) {
        // eslint-disable-next-line no-console
        console.error('Failed to activate assignment:', err)
      }
    }
  }

  const handleDelete = async (assignmentId: string) => {
    try {
      await dispatch(deleteAssignment(assignmentId)).unwrap()
      refetchPage()
    } catch (err) {
      // eslint-disable-next-line no-console
      console.error('Failed to delete assignment:', err)
    }
  }

  const refetchPage = () => {
    dispatch(fetchAssignments({ page: state.pagination.page, limit: state.pagination.limit, status: state.filters.status || undefined }))
  }

  const goPrev = () => {
    if (state.pagination.page > 1 && !fetching) {
      dispatch(fetchAssignments({ page: state.pagination.page - 1, limit: state.pagination.limit, status: state.filters.status || undefined }))
    }
  }

  const goNext = () => {
    if (state.pagination.page < state.pagination.pages && !fetching) {
      dispatch(fetchAssignments({ page: state.pagination.page + 1, limit: state.pagination.limit, status: state.filters.status || undefined }))
    }
  }

  const formatDuration = (minutes: number) => {
    const hours = Math.floor(minutes / 60)
    const mins = minutes % 60
    if (hours > 0) return `${hours}h ${mins}m`
    return `${mins}m`
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active':
        return 'bg-green-100 text-green-800 border-transparent'
      case 'completed':
        return 'bg-blue-100 text-blue-800 border-transparent'
      case 'draft':
      default:
        return 'bg-gray-100 text-gray-800 border-transparent'
    }
  }

  return {
    state,
    isFormOpen,
    setIsFormOpen,
    editingAssignment,
    setEditingAssignment,
    fetching,
    handleFilterChange,
    handleEdit,
    handleActivate,
    handleDelete,
    refetchPage,
    goPrev,
    goNext,
    formatDuration,
    getStatusColor,
  }
}


