import { createSlice, PayloadAction } from '@reduxjs/toolkit'
import {
  initiateAIGeneration,
  pollGenerationStatus,
  regenerateQuestion,
  bulkApproveQuestions,
  deleteGeneratedQuestion,
} from '@/store/thunks/aiGenerationThunks'
import type { RootState } from '@/store/store'

// Types aligned with plan/spec
export type Difficulty = 'easy' | 'medium' | 'hard'
export type QuestionType = 'mcq' | 'short' | 'scenario' | 'code' | 'audio'

export interface CodeTestCase {
  input: string
  expectedOutput: string
  isHidden?: boolean
}

export interface CodeLanguageConfig {
  language: string
  preCode?: string
  exampleInput?: string
  exampleOutput?: string
  testCases: CodeTestCase[]
}

export interface Rubric {
  keywords?: string[]
  mustInclude?: string[]
  misconceptions?: string[]
  partialCreditRules?: Record<string, number>
}

export interface GenerationConfig {
  jdText: string
  questionCounts: {
    mcq: number
    short: number
    scenario: number
    code: number
    audio: number
  }
  difficulty: Difficulty
  techStack: string[]
  codeLanguages?: string[]
}

export interface GeneratedQuestion {
  tempId: string
  _id?: string
  title?: string
  prompt: string
  type: QuestionType
  options?: string[]
  answerKey?: string
  rubric?: Rubric
  maxScore: number
  codeConfigs?: CodeLanguageConfig[]
  language?: string
  status: 'generating' | 'complete' | 'failed' | 'approved'
  error?: string
}

export interface GenerationProgress {
  total: number
  completed: number
  failed: number
}

export interface GenerationJob {
  jobId: string
  status: 'idle' | 'initiating' | 'in_progress' | 'completed' | 'failed'
  config: GenerationConfig
  progress: GenerationProgress
  startedAt?: string
  completedAt?: string
}

export interface AIGenerationState {
  activeJob: GenerationJob | null
  generatedQuestions: GeneratedQuestion[]
  isPolling: boolean
  errors: string[]
  generationHistory: GenerationJob[]
}

const initialState: AIGenerationState = {
  activeJob: null,
  generatedQuestions: [],
  isPolling: false,
  errors: [],
  generationHistory: [],
}

type UpdateQuestionFieldPayload = {
  tempId: string
  field: keyof GeneratedQuestion
  value: unknown
}

const aiGenerationSlice = createSlice({
  name: 'aiGeneration',
  initialState,
  reducers: {
    startGeneration(state, action: PayloadAction<GenerationConfig>) {
      const total = Object.values(action.payload.questionCounts).reduce((a, b) => a + b, 0)
      state.activeJob = {
        jobId: '',
        status: 'initiating',
        config: action.payload,
        progress: { total, completed: 0, failed: 0 },
        startedAt: new Date().toISOString(),
      }
      state.generatedQuestions = []
      state.errors = []
    },
    setJobId(state, action: PayloadAction<string>) {
      if (state.activeJob) {
        state.activeJob.jobId = action.payload
      }
    },
    updateProgress(state, action: PayloadAction<GenerationProgress>) {
      if (state.activeJob) {
        state.activeJob.progress = action.payload
      }
    },
    setJobStatus(
      state,
      action: PayloadAction<GenerationJob['status']>
    ) {
      if (state.activeJob) {
        state.activeJob.status = action.payload
        if (action.payload === 'completed') {
          state.activeJob.completedAt = new Date().toISOString()
          state.generationHistory.unshift(state.activeJob)
        }
      }
    },
    addGeneratedQuestion(state, action: PayloadAction<GeneratedQuestion>) {
      state.generatedQuestions.push(action.payload)
    },
    updateQuestionField(state, action: PayloadAction<UpdateQuestionFieldPayload>) {
      const q = state.generatedQuestions.find((x) => x.tempId === action.payload.tempId)
      if (q) {
        ;(q as any)[action.payload.field] = action.payload.value as never
      }
    },
    setQuestionStatus(
      state,
      action: PayloadAction<{ tempId: string; status: GeneratedQuestion['status']; error?: string }>
    ) {
      const q = state.generatedQuestions.find((x) => x.tempId === action.payload.tempId)
      if (q) {
        q.status = action.payload.status
        q.error = action.payload.error
      }
    },
    bulkUpdateQuestionStatus(
      state,
      action: PayloadAction<{ tempIds: string[]; status: GeneratedQuestion['status'] }>
    ) {
      const set = new Set(action.payload.tempIds)
      state.generatedQuestions.forEach((q) => {
        if (set.has(q.tempId)) q.status = action.payload.status
      })
    },
    removeQuestion(state, action: PayloadAction<string>) {
      state.generatedQuestions = state.generatedQuestions.filter((q) => q.tempId !== action.payload)
    },
    resetGeneration(state) {
      state.activeJob = null
      state.generatedQuestions = []
      state.isPolling = false
      state.errors = []
    },
    setPolling(state, action: PayloadAction<boolean>) {
      state.isPolling = action.payload
    },
    appendErrors(state, action: PayloadAction<string[]>) {
      state.errors.push(...action.payload)
    },
  },
  extraReducers: (builder) => {
    builder.addCase(initiateAIGeneration.fulfilled, (state, action) => {
      if (!state.activeJob) return
      state.activeJob.jobId = action.payload.jobId
      state.activeJob.status = 'in_progress'
    })

    builder.addCase(pollGenerationStatus.fulfilled, (state, action) => {
      if (!state.activeJob) {
        // Hydrate minimal job if missing (resume on refresh)
        state.activeJob = {
          jobId: action.payload.jobId,
          status: action.payload.status as any,
          config: {
            jdText: '',
            questionCounts: { mcq: 0, short: 0, scenario: 0, code: 0, audio: 0 },
            difficulty: 'medium',
            techStack: [],
            codeLanguages: [],
          },
          progress: action.payload.progress,
          startedAt: new Date().toISOString(),
        }
      } else {
        state.activeJob.status = action.payload.status as any
        state.activeJob.progress = action.payload.progress
      }
      const incoming = action.payload.questions || []
      const byTemp = new Map<string, GeneratedQuestion>()
      state.generatedQuestions.forEach((q) => byTemp.set(q.tempId, q))

      incoming.forEach((q: any) => {
        const tempId = q._id || `tmp_${q.type}_${Math.random().toString(36).slice(2, 8)}`
        const existing = byTemp.get(tempId)
        const normalized: GeneratedQuestion = {
          tempId,
          _id: q._id,
          title: q.title,
          prompt: q.prompt,
          type: q.type,
          options: q.options,
          answerKey: q.answerKey,
          rubric: q.rubric,
          maxScore: q.maxScore,
          codeConfigs: q.codeConfigs,
          language: q.language,
          status: 'complete',
        }
        if (existing) {
          byTemp.set(tempId, { ...existing, ...normalized })
        } else {
          byTemp.set(tempId, normalized)
        }
      })

      state.generatedQuestions = Array.from(byTemp.values())
      if (Array.isArray(action.payload.errors) && action.payload.errors.length) {
        state.errors.push(...action.payload.errors)
      }
    })

    builder.addCase(regenerateQuestion.fulfilled, (state, action) => {
      const { tempId, question } = action.payload as any
      const idx = state.generatedQuestions.findIndex((q) => q.tempId === tempId)
      if (idx !== -1) {
        state.generatedQuestions[idx] = {
          tempId,
          title: question.title,
          prompt: question.prompt,
          type: question.type,
          options: question.options,
          answerKey: question.answerKey,
          rubric: question.rubric,
          maxScore: question.maxScore,
          codeConfigs: question.codeConfigs,
          language: question.language,
          status: 'complete',
        }
      }
    })

    builder.addCase(bulkApproveQuestions.fulfilled, (state, action) => {
      const { tempIds, createdQuestions } = action.payload as any
      const byTemp = new Set(tempIds)
      // Assign created _ids only to those without _id, keep order mapping
      let createdIdx = 0
      state.generatedQuestions = state.generatedQuestions.map((q) => {
        if (!byTemp.has(q.tempId)) return q
        let id = q._id
        if (!id && createdIdx < (createdQuestions?.length || 0)) {
          id = createdQuestions[createdIdx++]._id
        }
        return { ...q, _id: id, status: 'approved' }
      })
    })

    builder.addCase(deleteGeneratedQuestion.fulfilled, (state, action) => {
      state.generatedQuestions = state.generatedQuestions.filter((q) => q.tempId !== action.payload)
    })
  },
})

export const {
  startGeneration,
  setJobId,
  updateProgress,
  setJobStatus,
  addGeneratedQuestion,
  updateQuestionField,
  setQuestionStatus,
  bulkUpdateQuestionStatus,
  removeQuestion,
  resetGeneration,
  setPolling,
  appendErrors,
} = aiGenerationSlice.actions

// Selectors
export const selectAIGeneration = (state: RootState) => state.aiGeneration
export const selectGenerationProgress = (state: RootState) => {
  const job = state.aiGeneration.activeJob
  if (!job) return 0
  if (job.progress.total === 0) return 0
  return Math.min(100, Math.round((job.progress.completed / job.progress.total) * 100))
}
export const selectQuestionsByType = (type: QuestionType) => (state: RootState) =>
  state.aiGeneration.generatedQuestions.filter((q) => q.type === type)
export const selectQuestionsByStatus = (status: GeneratedQuestion['status']) => (state: RootState) =>
  state.aiGeneration.generatedQuestions.filter((q) => q.status === status)
export const selectFailedQuestions = (state: RootState) =>
  state.aiGeneration.generatedQuestions.filter((q) => q.status === 'failed')
export const selectApprovedQuestions = (state: RootState) =>
  state.aiGeneration.generatedQuestions.filter((q) => q.status === 'approved')

export default aiGenerationSlice.reducer


