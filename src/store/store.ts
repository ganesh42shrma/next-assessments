import { configureStore } from '@reduxjs/toolkit'
import questionReducer from './slices/questionSlice'
import assignmentReducer from './slices/assignmentSlice'
import assessmentReducer from './slices/assessmentSlice'
import authReducer from './slices/authSlice'
import aiGenerationReducer from './slices/aiGenerationSlice'

export const store = configureStore({
  reducer: {
    questions: questionReducer,
    assignments: assignmentReducer,
    assessment: assessmentReducer,
    auth: authReducer,
    aiGeneration: aiGenerationReducer,
  },
})

export type RootState = ReturnType<typeof store.getState>
export type AppDispatch = typeof store.dispatch
