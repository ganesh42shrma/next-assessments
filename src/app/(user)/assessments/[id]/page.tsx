'use client'

import { Alert, AlertDescription } from '@/components/ui/alert'
import { AlertCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import Header from './components/Header'
import QuestionNav from './components/QuestionNav'
import QuestionCard from './components/QuestionCard'
import NavButtons from './components/NavButtons'
import SubmitDialog from './components/SubmitDialog'
import { useAssessment } from './hooks/useAssessment'
import { useProctoring } from './hooks/useProctoring'
import { AlertTriangle } from 'lucide-react'

export default function AssessmentPage() {
  const {
    status,
    router,
    state,
    showSubmitDialog,
    setShowSubmitDialog,
    isSubmitting,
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
  const { violations, enterFullscreen } = useProctoring({ requireFullscreen: true, disableContextMenu: true, disableClipboard: true })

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

  return (
    <div className="container mx-auto p-4 md:p-6">
      <div className="mb-4">
        <Alert>
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>
            For integrity, please stay in fullscreen. Violations detected: {violations}
            <span className="inline-block ml-3">
              <Button variant="outline" size="sm" onClick={enterFullscreen}>Enter fullscreen</Button>
            </span>
          </AlertDescription>
        </Alert>
      </div>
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

      <QuestionCard
        question={currentQuestion}
        index={currentIndex}
        value={state.responses[currentQuestion._id] || ''}
        onChange={(answer) => handleResponseChange(currentQuestion._id, answer)}
      />

      <NavButtons
        canPrev={currentIndex > 0}
        isLast={currentIndex === questions.length - 1}
        onPrev={handlePrevious}
        onNext={handleNext}
        onSubmitOpen={() => setShowSubmitDialog(true)}
        isSubmitting={isSubmitting}
      />

      <div className="mt-4 flex justify-end">
        <Button variant="destructive" onClick={() => router.push('/assignments')}>End Test</Button>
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
