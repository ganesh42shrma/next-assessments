import { createAsyncThunk } from '@reduxjs/toolkit'
import axios from 'axios'
import type { RootState } from '@/store/store'
import type { GenerationConfig, QuestionType } from '@/store/slices/aiGenerationSlice'

export const initiateAIGeneration = createAsyncThunk(
  'aiGeneration/initiate',
  async (config: GenerationConfig) => {
    const response = await axios.post('/api/admin/questions/ai-generate', config)
    return response.data as { jobId: string; status: 'initiating' | 'in_progress' }
  }
)

export const pollGenerationStatus = createAsyncThunk(
  'aiGeneration/poll',
  async (jobId: string) => {
    const response = await axios.get(`/api/admin/questions/ai-generate/${jobId}/status`)
    return response.data as {
      jobId: string
      status: 'initiating' | 'in_progress' | 'completed' | 'failed'
      progress: { total: number; completed: number; failed: number }
      questions: any[]
      errors: string[]
    }
  }
)

export const regenerateQuestion = createAsyncThunk(
  'aiGeneration/regenerate',
  async (
    params: { tempId: string; questionType: QuestionType; config: Partial<GenerationConfig> }
  ) => {
    const response = await axios.post(`/api/admin/questions/regenerate`, {
      type: params.questionType,
      config: params.config,
    })
    return { tempId: params.tempId, question: response.data }
  }
)

export const bulkApproveQuestions = createAsyncThunk(
  'aiGeneration/bulkApprove',
  async (tempIds: string[], { getState }) => {
    const state = getState() as RootState
    const questions = state.aiGeneration.generatedQuestions.filter((q) => tempIds.includes(q.tempId))

    // Only create those that are not already persisted
    const toCreate = questions.filter((q) => !q._id)
    let created: Array<{ _id: string }> = []
    if (toCreate.length > 0) {
      const response = await axios.post('/api/admin/questions/bulk-create', {
        questions: toCreate.map((q) => ({
          title: q.title,
          prompt: q.prompt,
          type: q.type,
          options: q.options,
          answerKey: q.answerKey,
          rubric: q.rubric,
          maxScore: q.maxScore,
          codeConfigs: q.codeConfigs,
          language: q.language,
        })),
      })
      created = response.data as Array<{ _id: string }>
    }
    return { tempIds, createdQuestions: created }
  }
)

export const deleteGeneratedQuestion = createAsyncThunk(
  'aiGeneration/delete',
  async (tempId: string, { getState }) => {
    const state = getState() as RootState
    const question = state.aiGeneration.generatedQuestions.find((q) => q.tempId === tempId)
    if (question?._id) {
      await axios.delete(`/api/questions/${question._id}`)
    }
    return tempId
  }
)


