export type QuestionType = 'mcq' | 'short' | 'scenario' | 'code' | 'audio' | 'ai-interview'

export interface Rubric {
  keywords: string[]
  mustInclude: string[]
  misconceptions?: string[]
  partialCreditRules?: Record<string, number>
}

export interface CodeTestCase {
  input?: string
  expectedOutput?: string
  isHidden?: boolean
}

export interface CodeLanguageConfig {
  language: string
  preCode?: string
  exampleInput?: string
  exampleOutput?: string
  testCases: CodeTestCase[]
}

export interface AIInterviewConfig {
  interviewType: 'technical' | 'behavioral' | 'mixed' | 'custom'
  durationMinutes: number // 2-10
  customPrompt?: string // For custom interview type
}

export interface Question {
  _id: string
  title?: string
  prompt: string
  type: QuestionType
  options?: string[]
  answerKey?: string
  rubric?: Rubric
  maxScore: number
  rubricVersion: number
  questionNumber?: number
  // New multi-language support for code questions
  codeConfigs?: CodeLanguageConfig[]
  // Deprecated single language
  language?: string // for legacy code questions
  // AI Interview configuration
  aiInterviewConfig?: AIInterviewConfig
  createdBy: string
  createdAt: Date
  updatedAt: Date
}

export interface CreateQuestionData {
  title?: string
  prompt: string
  type: QuestionType
  options?: string[]
  answerKey?: string
  rubric?: Rubric
  maxScore: number
  codeConfigs?: CodeLanguageConfig[]
  language?: string
  aiInterviewConfig?: AIInterviewConfig
  createdBy?: string
}
