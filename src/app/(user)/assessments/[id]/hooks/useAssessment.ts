'use client'

import { useEffect, useMemo, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { useSession } from 'next-auth/react'
import { useAppDispatch, useAppSelector } from '@/store/hooks'
import {
  fetchSubmission,
  setResponse,
  nextQuestion,
  prevQuestion,
  submitAssessment,
  decrementTime,
  saveProgress,
} from '@/store/slices/assessmentSlice'

export function useAssessment() {
  const params = useParams()
  const router = useRouter()
  const { data: session, status } = useSession()
  const dispatch = useAppDispatch()
  const state = useAppSelector(s => s.assessment)
  const [showSubmitDialog, setShowSubmitDialog] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const assignmentId = params.id as string

  useEffect(() => {
    if (status === 'authenticated' && assignmentId) {
      dispatch(fetchSubmission(assignmentId))
    }
  }, [dispatch, status, assignmentId])

  useEffect(() => {
    if (state.currentSubmission?.submittedAt) {
      router.push(`/results/${state.currentSubmission._id}`)
    }
  }, [state.currentSubmission, router])

  useEffect(() => {
    if (state.timeRemaining > 0) {
      const timer = setInterval(() => {
        dispatch(decrementTime())
      }, 1000)
      return () => clearInterval(timer)
    }
  }, [dispatch, state.timeRemaining])

  useEffect(() => {
    if (state.currentSubmission && Object.keys(state.responses).length > 0 && !state.currentSubmission.submittedAt) {
      const autoSaveTimer = setInterval(() => {
        dispatch(saveProgress({ submissionId: state.currentSubmission!._id, responses: state.responses }))
      }, 10000)
      return () => clearInterval(autoSaveTimer)
    }
  }, [dispatch, state.currentSubmission, state.responses])

  const handleResponseChange = (questionId: string, answer: string) => {
    dispatch(setResponse({ questionId, answer }))
  }

  const handleNext = () => {
    if (state.currentQuestionIndex < ((state.currentSubmission?.assignment.questions?.length) || 0) - 1) {
      dispatch(nextQuestion())
    }
  }

  const handlePrevious = () => {
    if (state.currentQuestionIndex > 0) {
      dispatch(prevQuestion())
    }
  }

  const handleSubmit = async () => {
    if (!state.currentSubmission) return
    setIsSubmitting(true)
    try {
      await dispatch(saveProgress({ submissionId: state.currentSubmission._id, responses: state.responses })).unwrap()
      await dispatch(submitAssessment(state.currentSubmission._id)).unwrap()
      router.push(`/results/${state.currentSubmission._id}`)
    } catch (err) {
      // eslint-disable-next-line no-alert
      alert(`Error: ${String(err)}`)
    } finally {
      setIsSubmitting(false)
      setShowSubmitDialog(false)
    }
  }

  const formatTime = (seconds: number) => {
    const hours = Math.floor(seconds / 3600)
    const minutes = Math.floor((seconds % 3600) / 60)
    const secs = seconds % 60
    if (hours > 0) return `${hours}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
    return `${minutes}:${secs.toString().padStart(2, '0')}`
  }

  const questions = useMemo(() => state.currentSubmission?.assignment.questions || [], [state.currentSubmission])
  const currentQuestion = questions[state.currentQuestionIndex]
  const progress = questions.length > 0 ? ((state.currentQuestionIndex + 1) / questions.length) * 100 : 0

  return {
    status,
    router,
    state,
    showSubmitDialog,
    setShowSubmitDialog,
    isSubmitting,
    setIsSubmitting,
    handleResponseChange,
    handleNext,
    handlePrevious,
    handleSubmit,
    formatTime,
    questions,
    currentQuestion,
    progress,
    dispatch,
  }
}


