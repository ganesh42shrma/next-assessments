import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit'
import { Submission, SubmissionWithDetails, QuestionResponse } from '@/types/grading'

interface AssessmentState {
  currentSubmission: SubmissionWithDetails | null
  responses: Record<string, string>
  currentQuestionIndex: number
  timeRemaining: number
  autoSaveStatus: 'saved' | 'saving' | 'error'
  loading: boolean
  error: string | null
  completedSubmissionId: string | null
}

const initialState: AssessmentState = {
  currentSubmission: null,
  responses: {},
  currentQuestionIndex: 0,
  timeRemaining: 0,
  autoSaveStatus: 'saved',
  loading: false,
  error: null,
  completedSubmissionId: null,
}

// Async thunks
export const fetchSubmission = createAsyncThunk<
  any,
  string,
  { rejectValue: { message: string; submissionId?: string | null } }
>(
  'assessment/fetchSubmission',
  async (assignmentId: string, { rejectWithValue }) => {
    const response = await fetch(`/api/attempts/${assignmentId}`)

    let data: any = null
    try {
      data = await response.json()
    } catch {
      // Ignore JSON parse errors; data remains null
    }

    if (!response.ok) {
      return rejectWithValue({
        message: data?.error || 'Failed to fetch submission',
        submissionId: data?.submissionId ?? null,
      })
    }

    return data
  }
)

export const saveProgress = createAsyncThunk(
  'assessment/saveProgress',
  async ({ submissionId, responses }: { submissionId: string; responses: Record<string, string> }) => {
    const response = await fetch('/api/attempts/save-progress', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ submissionId, responses }),
    })
    if (!response.ok) {
      const error = await response.json()
      throw new Error(error.error || 'Failed to save progress')
    }
    return response.json()
  }
)

export const submitAssessment = createAsyncThunk(
  'assessment/submitAssessment',
  async (submissionId: string) => {
    const response = await fetch(`/api/submissions/${submissionId}/submit`, {
      method: 'POST',
    })
    if (!response.ok) {
      const error = await response.json()
      throw new Error(error.error || 'Failed to submit assessment')
    }
    return response.json()
  }
)

const assessmentSlice = createSlice({
  name: 'assessment',
  initialState,
  reducers: {
    setResponse: (state, action: PayloadAction<{ questionId: string; answer: string }>) => {
      state.responses[action.payload.questionId] = action.payload.answer
    },
    setCurrentQuestion: (state, action: PayloadAction<number>) => {
      state.currentQuestionIndex = action.payload
    },
    nextQuestion: (state) => {
      state.currentQuestionIndex += 1
    },
    prevQuestion: (state) => {
      state.currentQuestionIndex -= 1
    },
    setTimeRemaining: (state, action: PayloadAction<number>) => {
      state.timeRemaining = action.payload
    },
    decrementTime: (state) => {
      if (state.timeRemaining > 0) {
        state.timeRemaining -= 1
      }
    },
    setAutoSaveStatus: (state, action: PayloadAction<'saved' | 'saving' | 'error'>) => {
      state.autoSaveStatus = action.payload
    },
    clearError: (state) => {
      state.error = null
    },
    resetAssessment: (state) => {
      state.currentSubmission = null
      state.responses = {}
      state.currentQuestionIndex = 0
      state.timeRemaining = 0
      state.autoSaveStatus = 'saved'
      state.loading = false
      state.error = null
      state.completedSubmissionId = null
    },
  },
  extraReducers: (builder) => {
    builder
      // Fetch submission
      .addCase(fetchSubmission.pending, (state) => {
        state.loading = true
        state.error = null
        state.completedSubmissionId = null
      })
      .addCase(fetchSubmission.fulfilled, (state, action) => {
        state.loading = false
        state.completedSubmissionId = null
        
        // Merge submission with full assignment details (including questions)
        state.currentSubmission = {
          ...action.payload.submission,
          assignment: action.payload.assignment,
        } as SubmissionWithDetails
        
        // Initialize responses from existing submission
        if (action.payload.submission.responses) {
          const responses: Record<string, string> = {}
          action.payload.submission.responses.forEach((response: QuestionResponse) => {
            responses[response.questionId] = response.answer
          })
          state.responses = responses
        }
        
        // Set time remaining if not submitted
        if (!action.payload.submission.submittedAt) {
          const durationMs = action.payload.assignment.duration * 60 * 1000
          const elapsed = Date.now() - new Date(action.payload.submission.startedAt).getTime()
          state.timeRemaining = Math.max(0, Math.floor((durationMs - elapsed) / 1000))
        }
      })
      .addCase(fetchSubmission.rejected, (state, action) => {
        state.loading = false
        state.currentSubmission = null
        state.responses = {}
        state.currentQuestionIndex = 0
        state.timeRemaining = 0

        const payload = action.payload as { message?: string; submissionId?: string | null } | undefined
        state.error = payload?.message || action.error.message || 'Failed to fetch submission'
        state.completedSubmissionId = payload?.submissionId ?? null
      })
      // Save progress
      .addCase(saveProgress.pending, (state) => {
        state.autoSaveStatus = 'saving'
      })
      .addCase(saveProgress.fulfilled, (state) => {
        state.autoSaveStatus = 'saved'
      })
      .addCase(saveProgress.rejected, (state) => {
        state.autoSaveStatus = 'error'
      })
      // Submit assessment
      .addCase(submitAssessment.pending, (state) => {
        state.loading = true
        state.error = null
      })
      .addCase(submitAssessment.fulfilled, (state, action) => {
        state.loading = false
        state.currentSubmission = action.payload.submission
        state.timeRemaining = 0
      })
      .addCase(submitAssessment.rejected, (state, action) => {
        state.loading = false
        state.error = action.error.message || 'Failed to submit assessment'
      })
  },
})

export const {
  setResponse,
  setCurrentQuestion,
  nextQuestion,
  prevQuestion,
  setTimeRemaining,
  decrementTime,
  setAutoSaveStatus,
  clearError,
  resetAssessment,
} = assessmentSlice.actions

export default assessmentSlice.reducer
