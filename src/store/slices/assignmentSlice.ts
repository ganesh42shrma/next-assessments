import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit'
import { Assignment, CreateAssignmentData } from '@/types/assignment'

interface AssignmentState {
  assignments: Assignment[]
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
    status: string | null
  }
  allTotal: number
}

const initialState: AssignmentState = {
  assignments: [],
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
    status: null,
  },
  allTotal: 0,
}

// Async thunks
export const fetchAssignments = createAsyncThunk(
  'assignments/fetchAssignments',
  async (params: { page?: number; limit?: number; status?: string }) => {
    const searchParams = new URLSearchParams()
    if (params.page) searchParams.set('page', params.page.toString())
    if (params.limit) searchParams.set('limit', params.limit.toString())
    if (params.status) searchParams.set('status', params.status)

    const response = await fetch(`/api/assignments?${searchParams}`)
    if (!response.ok) {
      const error = await response.json()
      throw new Error(error.error || 'Failed to fetch assignments')
    }
    return response.json()
  }
)

export const createAssignment = createAsyncThunk(
  'assignments/createAssignment',
  async (assignmentData: CreateAssignmentData) => {
    const response = await fetch('/api/assignments', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(assignmentData),
    })
    if (!response.ok) {
      const error = await response.json()
      throw new Error(error.error || 'Failed to create assignment')
    }
    return response.json()
  }
)

export const updateAssignment = createAsyncThunk(
  'assignments/updateAssignment',
  async ({ id, data }: { id: string; data: Partial<CreateAssignmentData> }) => {
    const response = await fetch(`/api/assignments/${id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(data),
    })
    if (!response.ok) {
      const error = await response.json()
      throw new Error(error.error || 'Failed to update assignment')
    }
    return response.json()
  }
)

export const activateAssignment = createAsyncThunk(
  'assignments/activateAssignment',
  async (id: string) => {
    const response = await fetch(`/api/assignments/${id}/activate`, {
      method: 'POST',
    })
    if (!response.ok) {
      const error = await response.json()
      throw new Error(error.error || 'Failed to activate assignment')
    }
    return response.json()
  }
)

export const deleteAssignment = createAsyncThunk(
  'assignments/deleteAssignment',
  async (id: string) => {
    const response = await fetch(`/api/assignments/${id}`, {
      method: 'DELETE',
    })
    if (!response.ok) {
      const error = await response.json()
      throw new Error(error.error || 'Failed to delete assignment')
    }
    return { id }
  }
)

const assignmentSlice = createSlice({
  name: 'assignments',
  initialState,
  reducers: {
    setFilter: (state, action: PayloadAction<{ status: string | null }>) => {
      state.filters = { ...state.filters, ...action.payload }
    },
    clearError: (state) => {
      state.error = null
    },
  },
  extraReducers: (builder) => {
    builder
      // Fetch assignments
      .addCase(fetchAssignments.pending, (state) => {
        if (state.assignments.length === 0) {
          state.loading = true
        } else {
          state.isFetching = true
        }
        state.error = null
      })
      .addCase(fetchAssignments.fulfilled, (state, action) => {
        state.loading = false
        state.isFetching = false
        state.assignments = action.payload.assignments
        state.pagination = action.payload.pagination
        // Preserve an unfiltered total for the "All" tab when no status filter is applied
        // meta.arg is available from createAsyncThunk containing the original params
        // Only update allTotal when fetching without a specific status
        if (!action.meta?.arg?.status) {
          state.allTotal = action.payload.pagination.total
        }
      })
      .addCase(fetchAssignments.rejected, (state, action) => {
        state.loading = false
        state.isFetching = false
        state.error = action.error.message || 'Failed to fetch assignments'
      })
      // Create assignment
      .addCase(createAssignment.pending, (state) => {
        state.loading = true
        state.error = null
      })
      .addCase(createAssignment.fulfilled, (state, action) => {
        state.loading = false
        state.assignments.unshift(action.payload.assignment)
        state.pagination.total += 1
        state.pagination.pages = Math.ceil(state.pagination.total / state.pagination.limit)
      })
      .addCase(createAssignment.rejected, (state, action) => {
        state.loading = false
        state.error = action.error.message || 'Failed to create assignment'
      })
      // Update assignment
      .addCase(updateAssignment.pending, (state) => {
        state.loading = true
        state.error = null
      })
      .addCase(updateAssignment.fulfilled, (state, action) => {
        state.loading = false
        const index = state.assignments.findIndex(a => a._id === action.payload.assignment._id)
        if (index !== -1) {
          state.assignments[index] = action.payload.assignment
        }
      })
      .addCase(updateAssignment.rejected, (state, action) => {
        state.loading = false
        state.error = action.error.message || 'Failed to update assignment'
      })
      // Activate assignment
      .addCase(activateAssignment.pending, (state) => {
        state.loading = true
        state.error = null
      })
      .addCase(activateAssignment.fulfilled, (state, action) => {
        state.loading = false
        const index = state.assignments.findIndex(a => a._id === action.payload.assignment._id)
        if (index !== -1) {
          state.assignments[index] = action.payload.assignment
        }
      })
      .addCase(activateAssignment.rejected, (state, action) => {
        state.loading = false
        state.error = action.error.message || 'Failed to activate assignment'
      })
      // Delete assignment
      .addCase(deleteAssignment.pending, (state) => {
        state.loading = true
        state.error = null
      })
      .addCase(deleteAssignment.fulfilled, (state, action) => {
        state.loading = false
        state.assignments = state.assignments.filter(a => a._id !== action.payload.id)
        state.pagination.total -= 1
        state.pagination.pages = Math.ceil(state.pagination.total / state.pagination.limit)
      })
      .addCase(deleteAssignment.rejected, (state, action) => {
        state.loading = false
        state.error = action.error.message || 'Failed to delete assignment'
      })
  },
})

export const { setFilter, clearError } = assignmentSlice.actions
export default assignmentSlice.reducer
