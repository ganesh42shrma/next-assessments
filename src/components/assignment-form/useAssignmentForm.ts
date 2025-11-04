'use client'

import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useAppDispatch, useAppSelector } from '@/store/hooks'
import { createAssignment, updateAssignment } from '@/store/slices/assignmentSlice'
import { fetchQuestions } from '@/store/slices/questionSlice'
import { assignmentSchema, AssignmentFormData } from './schema'

interface Params {
  assignment?: any
  onSuccess: () => void
}

export function useAssignmentForm({ assignment, onSuccess }: Params) {
  const dispatch = useAppDispatch()
  const { questions } = useAppSelector(state => state.questions)
  const [selectedQuestions, setSelectedQuestions] = useState<string[]>([])
  const [selectedUsers, setSelectedUsers] = useState<string[]>([])
  const [questionSearch, setQuestionSearch] = useState('')
  const [userSearch, setUserSearch] = useState('')
  const [availableUsers, setAvailableUsers] = useState<any[]>([])

  const form = useForm<AssignmentFormData>({
    resolver: zodResolver(assignmentSchema),
    defaultValues: {
      title: assignment?.title || '',
      description: assignment?.description || '',
      duration: assignment?.duration || 60,
      expiresAt: assignment?.expiresAt ? new Date(assignment.expiresAt) : undefined,
    },
  })

  useEffect(() => {
    dispatch(fetchQuestions({ page: 1, limit: 100 }))
    ;(async () => {
      try {
        const response = await fetch('/api/users')
        if (response.ok) {
          const data = await response.json()
          setAvailableUsers(data.users || [])
        }
      } catch (error) {
         
        console.error('Failed to fetch users:', error)
      }
    })()
  }, [dispatch])

  useEffect(() => {
    if (!assignment) return
    // Reset form fields when editing an existing assignment
    form.reset({
      title: assignment.title || '',
      description: assignment.description || '',
      duration: assignment.duration || 60,
      expiresAt: assignment.expiresAt ? new Date(assignment.expiresAt) : undefined,
    })
    const questionIds = assignment.questions?.map((q: any) => (typeof q === 'string' ? q : q._id)) || []
    const userIds = assignment.assignedTo?.map((u: any) => (typeof u === 'string' ? u : u._id)) || []
    // Use setTimeout to avoid synchronous setState in effect
    setTimeout(() => {
      setSelectedQuestions(questionIds)
      setSelectedUsers(userIds)
    }, 0)
  }, [assignment, form])

  const filteredQuestions = questions.filter(q =>
    q.prompt.toLowerCase().includes(questionSearch.toLowerCase()) ||
    q.type.toLowerCase().includes(questionSearch.toLowerCase()),
  )

  const filteredUsers = availableUsers.filter(user =>
    user.name.toLowerCase().includes(userSearch.toLowerCase()) ||
    user.email.toLowerCase().includes(userSearch.toLowerCase()),
  )

  const toggleQuestion = (questionId: string) => {
    setSelectedQuestions(prev =>
      prev.includes(questionId) ? prev.filter(id => id !== questionId) : prev.length < 5 ? [...prev, questionId] : prev,
    )
  }

  const toggleUser = (userId: string) => {
    setSelectedUsers(prev => (prev.includes(userId) ? prev.filter(id => id !== userId) : [...prev, userId]))
  }

  const removeQuestion = (questionId: string) => setSelectedQuestions(prev => prev.filter(id => id !== questionId))
  const removeUser = (userId: string) => setSelectedUsers(prev => prev.filter(id => id !== userId))

  const onSubmit = async (data: AssignmentFormData) => {
    try {
      if (selectedQuestions.length === 0) {
         
        alert('Please select at least one question')
        return
      }
      if (selectedUsers.length === 0) {
         
        alert('Please select at least one user')
        return
      }

      const assignmentData = { ...data, questions: selectedQuestions, assignedTo: selectedUsers }

      if (assignment) {
        await dispatch(updateAssignment({ id: assignment._id, data: assignmentData })).unwrap()
      } else {
        await dispatch(createAssignment(assignmentData)).unwrap()
      }
      onSuccess()
    } catch (error: any) {
       
      console.error('Failed to save assignment:', error)
       
      alert(`Error: ${error.message || 'Failed to save assignment'}`)
    }
  }

  const getQuestionTypeColor = (type: string) => {
    const colors = {
      mcq: 'bg-blue-100 text-blue-800',
      short: 'bg-green-100 text-green-800',
      scenario: 'bg-purple-100 text-purple-800',
      code: 'bg-orange-100 text-orange-800',
      audio: 'bg-pink-100 text-pink-800',
    }
    return colors[type as keyof typeof colors] || 'bg-gray-100 text-gray-800'
  }

  return {
    form,
    questions,
    selectedQuestions,
    setSelectedQuestions,
    selectedUsers,
    setSelectedUsers,
    questionSearch,
    setQuestionSearch,
    userSearch,
    setUserSearch,
    availableUsers,
    filteredQuestions,
    filteredUsers,
    toggleQuestion,
    toggleUser,
    removeQuestion,
    removeUser,
    onSubmit,
    getQuestionTypeColor,
    assignment,
  }
}


