export interface AIFeedback {
  correctness: 'Correct' | 'Partially Correct' | 'Incorrect'
  score: number
  rationale: string
  suggestions: string[]
  flaggedIssues?: string[] // PII, toxicity
  // Candidate-facing actionable guidance
  userImprovementTips?: string[]
  // HR-facing narrative summary paragraph
  hrSummary?: string
  insights?: {
    rubricCoverage?: {
      mustIncludeCovered: number // 0..1 fraction
      keywordMatches: number // count of keywords matched
      misconceptionsFound?: string[]
    }
    strengths?: string[]
    weaknesses?: string[]
    improvementAreas?: string[]
    complexityEstimate?: 'Low' | 'Medium' | 'High'
    hallucinationRisk?: 'Low' | 'Medium' | 'High'
    scoreBreakdown?: Array<{ aspect: string; score: number; max: number }>
  }
}

export interface Judge0Result {
  status: {
    id: number
    description: string
  }
  stdout?: string
  stderr?: string
  compile_output?: string
  time?: string
  memory?: string
}

export interface QuestionResponse {
  questionId: string
  answer: string | string // string for text, S3 URL for audio
  aiFeedback?: AIFeedback
  judge0Result?: Judge0Result
  score: number
}

export interface OverallFeedback {
  userFeedback: string // Candidate-facing overall assessment feedback
  hrSummary: string // HR-facing detailed overall assessment summary
  strengths: string[]
  weaknesses: string[]
  recommendations: string[]
  overallScore: number // Overall assessment score as percentage (0-100)
}

export interface Submission {
  _id: string
  user: string // User ID
  assignment: string // Assignment ID
  responses: QuestionResponse[]
  totalScore: number
  maxTotalScore: number
  feedbackGenerated: boolean
  overallFeedback?: OverallFeedback
  startedAt: Date
  submittedAt?: Date
  createdAt: Date
  updatedAt: Date
}

export interface SubmissionWithDetails extends Omit<Submission, 'user' | 'assignment'> {
  user: {
    _id: string
    name: string
    email: string
  }
  assignment: {
    _id: string
    title: string
    duration: number
    questions?: Array<{
      _id: string
      prompt: string
      type: string
      options?: string[]
      maxScore: number
      language?: string
    }>
  }
}
