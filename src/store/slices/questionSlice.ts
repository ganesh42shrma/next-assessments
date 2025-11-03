import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit'
import { Question, CreateQuestionData } from '@/types/question'

interface QuestionState {
  questions: Question[]
  loading: boolean
  isFetching: boolean
  error: string | null
  pagination: {
    page: number
    limit: number
    total: number
    pages: number
  }
  filters: {
    type: string | null
  }
  allTotal: number
}

const initialState: QuestionState = {
  questions: [],
  loading: false,
  isFetching: false,
  error: null,
  pagination: {
    page: 1,
    limit: 10,
    total: 0,
    pages: 0,
  },
  filters: {
    type: null,
  },
  allTotal: 0,
}

// Async thunks
export const fetchQuestions = createAsyncThunk(
  'questions/fetchQuestions',
  async (params: { page?: number; limit?: number; type?: string }) => {
    const searchParams = new URLSearchParams()
    if (params.page) searchParams.set('page', params.page.toString())
    if (params.limit) searchParams.set('limit', params.limit.toString())
    if (params.type) searchParams.set('type', params.type)

    const response = await fetch(`/api/questions?${searchParams}`)
    if (!response.ok) {
      const error = await response.json()
      throw new Error(error.error || 'Failed to fetch questions')
    }
    return response.json()
  }
)

export const createQuestion = createAsyncThunk(
  'questions/createQuestion',
  async (questionData: CreateQuestionData) => {
    const response = await fetch('/api/questions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(questionData),
    })
    if (!response.ok) {
      const error = await response.json()
      throw new Error(error.error || 'Failed to create question')
    }
    return response.json()
  }
)

export const updateQuestion = createAsyncThunk(
  'questions/updateQuestion',
  async ({ id, data }: { id: string; data: Partial<CreateQuestionData> }) => {
    const response = await fetch(`/api/questions/${id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(data),
    })
    if (!response.ok) {
      const error = await response.json()
      throw new Error(error.error || 'Failed to update question')
    }
    return response.json()
  }
)

export const deleteQuestion = createAsyncThunk(
  'questions/deleteQuestion',
  async (id: string) => {
    const response = await fetch(`/api/questions/${id}`, {
      method: 'DELETE',
    })
    if (!response.ok) {
      const error = await response.json()
      throw new Error(error.error || 'Failed to delete question')
    }
    return { id }
  }
)

const questionSlice = createSlice({
  name: 'questions',
  initialState,
  reducers: {
    setFilter: (state, action: PayloadAction<{ type: string | null }>) => {
      state.filters = { ...state.filters, ...action.payload }
    },
    clearError: (state) => {
      state.error = null
    },
  },
  extraReducers: (builder) => {
    builder
      // Fetch questions
      .addCase(fetchQuestions.pending, (state) => {
        // Use full-page loading only on first load with no data; otherwise localized fetching
        if (state.questions.length === 0) {
          state.loading = true
        } else {
          state.isFetching = true
        }
        state.error = null
      })
      .addCase(fetchQuestions.fulfilled, (state, action) => {
        state.loading = false
        state.isFetching = false
        state.questions = action.payload.questions
        state.pagination = action.payload.pagination
        // Preserve an unfiltered total for the "All" tab when no type filter is applied
        if (!action.meta?.arg?.type) {
          state.allTotal = action.payload.pagination.total
        }
      })
      .addCase(fetchQuestions.rejected, (state, action) => {
        state.loading = false
        state.isFetching = false
        state.error = action.error.message || 'Failed to fetch questions'
      })
      // Create question
      .addCase(createQuestion.pending, (state) => {
        state.loading = true
        state.error = null
      })
      .addCase(createQuestion.fulfilled, (state, action) => {
        state.loading = false
        state.questions.unshift(action.payload.question)
        state.pagination.total += 1
        state.pagination.pages = Math.ceil(state.pagination.total / state.pagination.limit)
      })
      .addCase(createQuestion.rejected, (state, action) => {
        state.loading = false
        state.error = action.error.message || 'Failed to create question'
      })
      // Update question
      .addCase(updateQuestion.pending, (state) => {
        state.loading = true
        state.error = null
      })
      .addCase(updateQuestion.fulfilled, (state, action) => {
        state.loading = false
        const index = state.questions.findIndex(q => q._id === action.payload.question._id)
        if (index !== -1) {
          state.questions[index] = action.payload.question
        }
      })
      .addCase(updateQuestion.rejected, (state, action) => {
        state.loading = false
        state.error = action.error.message || 'Failed to update question'
      })
      // Delete question
      .addCase(deleteQuestion.pending, (state) => {
        state.loading = true
        state.error = null
      })
      .addCase(deleteQuestion.fulfilled, (state, action) => {
        state.loading = false
        state.questions = state.questions.filter(q => q._id !== action.payload.id)
        state.pagination.total -= 1
        state.pagination.pages = Math.ceil(state.pagination.total / state.pagination.limit)
      })
      .addCase(deleteQuestion.rejected, (state, action) => {
        state.loading = false
        state.error = action.error.message || 'Failed to delete question'
      })
  },
})

export const { setFilter, clearError } = questionSlice.actions
export default questionSlice.reducer
