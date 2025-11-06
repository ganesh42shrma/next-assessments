'use client'

import { Alert, AlertDescription } from '@/components/ui/alert'
import { AlertCircle, AlertTriangle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import Header from './components/Header'
import QuestionNav from './components/QuestionNav'
import QuestionCard from './components/QuestionCard'
import NavButtons from './components/NavButtons'
import SubmitDialog from './components/SubmitDialog'
import { useAssessment } from './hooks/useAssessment'
import { useProctoring } from './hooks/useProctoring'
import { saveProgress } from '@/store/slices/assessmentSlice'
import { useCallback, useRef } from 'react'

export default function AssessmentPage() {
  const {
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
  } = useAssessment()
  
  const isAutoSubmitting = useRef(false)
  
  const handleMaxViolations = useCallback(async () => {
    if (!state.currentSubmission || isSubmitting || isAutoSubmitting.current) {
      console.log('Skipping auto-submit - already in progress or no submission')
      return
    }
    
    console.log('Auto-submitting due to max violations...')
    isAutoSubmitting.current = true
    setIsSubmitting(true)
    
    try {
      // Save current progress
      console.log('Saving progress before submission...')
      await dispatch(saveProgress({ 
        submissionId: state.currentSubmission._id, 
        responses: state.responses 
      })).unwrap()
      
      console.log('Progress saved, submitting assessment...')
      // Submit with max_violations reason and time remaining
      const response = await fetch(`/api/submissions/${state.currentSubmission._id}/submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          reason: 'max_violations',
          timeRemaining: state.timeRemaining 
        }),
      })
      
      if (!response.ok) {
        const errorData = await response.json()
        console.error('Submission failed:', errorData)
        throw new Error(errorData.error || 'Failed to submit assessment')
      }
      
      console.log('Assessment submitted, redirecting to dashboard...')
      // Redirect to dashboard; results will be available when processing completes
      router.push('/user/dashboard')
    } catch (error) {
      console.error('Failed to auto-submit:', error)
      alert(`Failed to submit assessment after max violations: ${error}`)
      isAutoSubmitting.current = false
      setIsSubmitting(false)
    }
  }, [state.currentSubmission, state.responses, state.timeRemaining, isSubmitting, dispatch, router, setIsSubmitting])
  
  const { violations, enterFullscreen } = useProctoring({ 
    requireFullscreen: true, 
    disableContextMenu: true, 
    disableClipboard: true,
    submissionId: state.currentSubmission?._id,
    onMaxViolations: handleMaxViolations,
  })

  if (status === 'loading' || state.loading) {
    return (
      <div className="container mx-auto p-6">
        <div className="flex items-center justify-center h-64">
          <div className="text-lg">Loading assessment...</div>
        </div>
      </div>
    )
  }

  if (status === 'unauthenticated') {
    router.push('/login')
    return null
  }

  if (state.error) {
    return (
      <div className="container mx-auto p-6">
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{state.error}</AlertDescription>
        </Alert>
      </div>
    )
  }

  if (!state.currentSubmission) {
    return (
      <div className="container mx-auto p-6">
        <div className="text-center">
          <h1 className="text-2xl font-bold mb-4">Assessment not found</h1>
          <Button onClick={() => router.push('/user/dashboard')}>
            Back to Dashboard
          </Button>
        </div>
      </div>
    )
  }

  // Check if already submitted - show loading while redirecting (redirect happens in useEffect)
  if (state.currentSubmission.submittedAt) {
    return (
      <div className="container mx-auto p-6">
        <div className="flex items-center justify-center h-64">
          <div className="text-lg">Redirecting to results...</div>
        </div>
      </div>
    )
  }

  const assignment = state.currentSubmission.assignment
  
  // Safety check: ensure questions are loaded
  if (questions.length === 0) {
    return (
      <div className="container mx-auto p-6">
        <div className="flex items-center justify-center h-64">
          <div className="text-lg">Loading questions...</div>
        </div>
      </div>
    )
  }
  
  const currentIndex = state.currentQuestionIndex

  const MAX_VIOLATIONS = 5
  const violationPercentage = (violations / MAX_VIOLATIONS) * 100
  const isNearMax = violations >= 3

  return (
    <div className="h-screen overflow-hidden flex flex-col bg-background">
      <div className="flex-shrink-0 px-4 md:px-6 pt-4 md:pt-6">
      {violations > 0 && (
        <div className="mb-4">
          <Alert variant={isNearMax ? "destructive" : "default"} className={isNearMax ? "border-red-500 bg-red-50" : "border-orange-500 bg-orange-50"}>
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>
              <div className="flex items-center justify-between">
                <div>
                  <span className="font-semibold">
                    Proctoring Violations: {violations}/{MAX_VIOLATIONS}
                  </span>
                  {isNearMax && (
                    <span className="ml-2 text-red-700 font-bold">
                      ⚠️ Assessment will auto-submit at {MAX_VIOLATIONS} violations!
                    </span>
                  )}
                  <div className="text-sm mt-1">
                    {violations < 3 && "Please stay in fullscreen mode and avoid suspicious activities."}
                    {violations >= 3 && violations < 5 && "CRITICAL: Stay focused! You're close to the maximum limit."}
                  </div>
                </div>
                {!document.fullscreenElement && (
                  <Button variant="outline" size="sm" onClick={enterFullscreen}>
                    Re-enter fullscreen
                  </Button>
                )}
              </div>
              {/* Progress bar */}
              <div className="mt-2 w-full bg-gray-200 rounded-full h-2">
                <div 
                  className={`h-2 rounded-full transition-all ${
                    violations >= 4 ? 'bg-red-600' : 
                    violations >= 3 ? 'bg-orange-500' : 
                    'bg-yellow-500'
                  }`}
                  style={{ width: `${Math.min(violationPercentage, 100)}%` }}
                />
              </div>
            </AlertDescription>
          </Alert>
        </div>
      )}
      <Header
        title={assignment.title}
        index={currentIndex}
        total={questions.length}
        timeText={state.timeRemaining > 0 ? formatTime(state.timeRemaining) : '00:00'}
        autoSaveStatus={state.autoSaveStatus}
        progress={progress}
      />

      <QuestionNav
        questions={questions}
        currentIndex={currentIndex}
        onSelect={(i) => dispatch({ type: 'assessment/setCurrentQuestion', payload: i })}
      />
      </div>

      {/* Scrollable content area - only left pane scrolls for code questions */}
      <div className="flex-1 overflow-hidden px-4 md:px-6 pb-4 md:pb-6">
        <QuestionCard
          question={currentQuestion}
          index={currentIndex}
          value={state.responses[currentQuestion._id] || ''}
          onChange={(answer) => handleResponseChange(currentQuestion._id, answer)}
        />
      </div>

      {/* Fixed bottom section */}
      <div className="flex-shrink-0 px-4 md:px-6 pb-4 md:pb-6 space-y-4">
        <NavButtons
          canPrev={currentIndex > 0}
          isLast={currentIndex === questions.length - 1}
          onPrev={handlePrevious}
          onNext={handleNext}
          onSubmitOpen={() => setShowSubmitDialog(true)}
          isSubmitting={isSubmitting}
        />

        <div className="flex justify-end">
          <Button variant="destructive" onClick={() => router.push('/assignments')}>End Test</Button>
        </div>
      </div>

      <SubmitDialog
        open={showSubmitDialog}
        onOpenChange={setShowSubmitDialog}
        answered={Object.keys(state.responses).length}
        total={questions.length}
        onConfirm={handleSubmit}
        isSubmitting={isSubmitting}
      />
    </div>
  )
}
