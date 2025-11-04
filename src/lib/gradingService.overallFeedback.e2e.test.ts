import { describe, it, expect, beforeEach, vi, afterEach, beforeAll } from 'vitest'
import { gradeSubmission } from '@/lib/gradingService'
import mongoose from 'mongoose'

// Mock database connection
vi.mock('@/lib/db', () => ({
  default: vi.fn().mockResolvedValue(undefined),
}))

// Mock models
const mockSubmission = {
  _id: new mongoose.Types.ObjectId(),
  user: { _id: 'user1', name: 'Test User', email: 'test@example.com' },
  assignment: { _id: 'assign1', title: 'Test Assessment', duration: 60 },
  responses: [],
  totalScore: 0,
  maxTotalScore: 50,
  feedbackGenerated: false,
  save: vi.fn().mockResolvedValue(undefined),
  populate: vi.fn().mockReturnThis(),
}

const mockQuestions = [
  {
    _id: new mongoose.Types.ObjectId(),
    prompt: 'What is React?',
    type: 'short',
    maxScore: 10,
    rubric: { keywords: ['component'], mustInclude: ['JavaScript'] },
  },
  {
    _id: new mongoose.Types.ObjectId(),
    prompt: 'Explain async/await',
    type: 'scenario',
    maxScore: 15,
    rubric: { keywords: ['promise'], mustInclude: ['await'] },
  },
  {
    _id: new mongoose.Types.ObjectId(),
    prompt: 'Write a function to reverse a string',
    type: 'code',
    maxScore: 15,
    language: 'python',
    answerKey: '{"python": "def reverse(s): return s[::-1]"}',
  },
  {
    _id: new mongoose.Types.ObjectId(),
    prompt: 'What is the capital of France?',
    type: 'mcq',
    maxScore: 10,
    options: ['London', 'Paris', 'Berlin'],
    answerKey: 'Paris',
  },
]

vi.mock('@/models/Submission', () => ({
  default: {
    findById: vi.fn().mockReturnValue({
      populate: vi.fn().mockReturnThis(),
    }),
  },
}))

vi.mock('@/models/Question', () => ({
  default: {
    find: vi.fn(),
  },
}))

// Mock Hugging Face and other external services
vi.mock('@/lib/aiEvaluator', async () => {
  const actual = await vi.importActual('@/lib/aiEvaluator')
  return {
    ...actual,
    gradeResponse: vi.fn().mockResolvedValue({
      correctness: 'Partially Correct',
      score: 7,
      rationale: 'Good answer with some areas for improvement',
      suggestions: ['Add more detail', 'Provide examples'],
      flaggedIssues: [],
      userImprovementTips: ['Focus on clarity', 'Add examples'],
      hrSummary: 'Candidate demonstrated understanding but needs more depth',
      insights: {
        rubricCoverage: {
          mustIncludeCovered: 0.7,
          keywordMatches: 3,
          misconceptionsFound: [],
        },
        strengths: ['Clear structure', 'Relevant concepts'],
        weaknesses: ['Lacks depth', 'Missing examples'],
        improvementAreas: ['Expand on key points'],
        complexityEstimate: 'Medium',
        hallucinationRisk: 'Low',
        scoreBreakdown: [
          { aspect: 'Clarity', score: 4, max: 5 },
          { aspect: 'Coverage', score: 3, max: 5 },
        ],
      },
    }),
    generateOverallFeedback: vi.fn().mockImplementation(async (title, questions, responses, totalScore, maxTotalScore) => {
      const percentage = maxTotalScore > 0 ? Math.round((totalScore / maxTotalScore) * 100) : 0
      return {
        userFeedback: `You scored ${percentage}% on this assessment. ${percentage >= 80 ? 'Excellent work!' : percentage >= 60 ? 'Good effort! There\'s room for improvement in some areas.' : 'Keep practicing and reviewing the material.'}`,
        hrSummary: `Candidate scored ${percentage}% (${totalScore}/${maxTotalScore} points) on the assessment "${title}". ${percentage >= 80 ? 'Strong performance indicating solid understanding of the material.' : percentage >= 60 ? 'Moderate performance with some areas needing attention.' : 'Performance indicates significant gaps in understanding that should be addressed.'} Review individual question feedback for detailed analysis.`,
        strengths: percentage >= 60 ? [
          'Clear communication in written responses',
          'Demonstrated understanding of core concepts',
          'Completed all questions',
          'Good structure in answers',
        ] : [],
        weaknesses: percentage < 80 ? [
          'Lacks depth in some areas',
          'Missing concrete examples',
          'Some concepts need reinforcement',
        ] : [],
        recommendations: [
          'Review feedback for each question',
          'Focus on areas with lower scores',
          'Practice similar problems',
          'Build deeper understanding of core concepts',
        ],
        overallScore: percentage,
      }
    }),
    checkForToxicity: vi.fn().mockResolvedValue([]),
    checkForPII: vi.fn().mockResolvedValue([]),
  }
})

vi.mock('@/lib/judge0Client', () => ({
  submitCodeAndWait: vi.fn().mockResolvedValue({
    status: { id: 3, description: 'Accepted' },
    stdout: 'Hello World',
    stderr: '',
    compile_output: '',
    time: '0.001',
    memory: '1234',
  }),
  getLanguageId: vi.fn().mockReturnValue(71), // Python
  getSubmissionScore: vi.fn().mockReturnValue(1),
  wrapCodeForExecution: vi.fn().mockReturnValue({
    wrappedCode: 'print("Hello World")',
    processedStdin: '',
  }),
}))

describe('Grading Service - Overall Feedback E2E', () => {
  let testSubmission: any

  beforeEach(async () => {
    vi.clearAllMocks()

    // Setup mock submission with responses
    testSubmission = {
      ...mockSubmission,
      _id: new mongoose.Types.ObjectId(),
      responses: mockQuestions.map((q, idx) => ({
        questionId: q._id,
        answer: q.type === 'mcq' ? 'Paris' : q.type === 'code' ? 'def reverse(s): return s[::-1]' : 'This is a test answer for the question.',
        score: 0,
      })),
    }

    // Mock Submission.findById with populate chain
    const Submission = await import('@/models/Submission')
    const mockFindById = vi.fn().mockReturnValue({
      populate: vi.fn().mockReturnValue(testSubmission as any),
    })
    vi.mocked(Submission.default.findById).mockImplementation(mockFindById)

    // Mock Question.find
    const Question = await import('@/models/Question')
    vi.mocked(Question.default.find).mockResolvedValue(mockQuestions as any)
  })

  afterEach(async () => {
    vi.clearAllMocks()
  })

  it('should grade all questions and generate overall feedback', async () => {
    const result = await gradeSubmission(testSubmission._id.toString())

    // Verify grading results
    expect(result).toBeDefined()
    expect(result.totalScore).toBeGreaterThan(0)
    expect(result.maxTotalScore).toBe(50)
    expect(result.percentage).toBeGreaterThanOrEqual(0)
    expect(result.percentage).toBeLessThanOrEqual(100)

    // Verify overall feedback was generated
    expect(result.overallFeedback).toBeDefined()
    expect(result.overallFeedback?.userFeedback).toBeDefined()
    expect(result.overallFeedback?.hrSummary).toBeDefined()
    expect(result.overallFeedback?.strengths).toBeDefined()
    expect(Array.isArray(result.overallFeedback?.strengths)).toBe(true)
    expect(result.overallFeedback?.weaknesses).toBeDefined()
    expect(Array.isArray(result.overallFeedback?.weaknesses)).toBe(true)
    expect(result.overallFeedback?.recommendations).toBeDefined()
    expect(Array.isArray(result.overallFeedback?.recommendations)).toBe(true)
    expect(result.overallFeedback?.overallScore).toBeGreaterThanOrEqual(0)
    expect(result.overallFeedback?.overallScore).toBeLessThanOrEqual(100)

    // Verify submission.save was called
    expect(testSubmission.save).toHaveBeenCalled()

    // Verify overall feedback was set on submission
    expect(testSubmission.feedbackGenerated).toBe(true)
    expect(testSubmission.overallFeedback).toBeDefined()
    expect(testSubmission.overallFeedback?.userFeedback).toBeDefined()
    expect(testSubmission.overallFeedback?.hrSummary).toBeDefined()
    expect(testSubmission.overallFeedback?.overallScore).toBe(result.percentage)

    // Verify individual question scores were updated
    expect(testSubmission.responses.length).toBe(4)
    testSubmission.responses.forEach((response: any) => {
      expect(response.score).toBeGreaterThanOrEqual(0)
      if (response.questionId.toString() === mockQuestions[0]._id.toString()) {
        // Short answer question should have AI feedback
        expect(response.aiFeedback).toBeDefined()
        expect(response.aiFeedback.correctness).toBeDefined()
        expect(response.aiFeedback.score).toBeDefined()
      }
      if (response.questionId.toString() === mockQuestions[2]._id.toString()) {
        // Code question should have judge0Result
        expect(response.judge0Result).toBeDefined()
      }
    })
  })

  it('should handle empty responses gracefully', async () => {
    const emptySubmission = {
      ...mockSubmission,
      _id: new mongoose.Types.ObjectId(),
      responses: mockQuestions.map(q => ({
        questionId: q._id,
        answer: '',
        score: 0,
      })),
    }

    const Submission = await import('@/models/Submission')
    const mockFindById = vi.fn().mockReturnValue({
      populate: vi.fn().mockReturnValue(emptySubmission as any),
    })
    vi.mocked(Submission.default.findById).mockImplementation(mockFindById)

    const result = await gradeSubmission(emptySubmission._id.toString())

    expect(result).toBeDefined()
    expect(result.totalScore).toBe(0)
    expect(result.overallFeedback).toBeDefined()
    expect(result.overallFeedback?.overallScore).toBe(0)
  })

  it('should not regenerate feedback if already graded', async () => {
    // First grading
    await gradeSubmission(testSubmission._id.toString())

    // Try to grade again
    await expect(gradeSubmission(testSubmission._id.toString())).rejects.toThrow('Submission already graded')
  })

  it('should handle missing questions gracefully', async () => {
    // Create submission with non-existent question ID
    const badSubmission = {
      ...mockSubmission,
      _id: new mongoose.Types.ObjectId(),
      responses: [
        {
          questionId: new mongoose.Types.ObjectId(),
          answer: 'Test',
          score: 0,
        },
      ],
      maxTotalScore: 10,
    }

    const Submission = await import('@/models/Submission')
    const Question = await import('@/models/Question')
    const mockFindById = vi.fn().mockReturnValue({
      populate: vi.fn().mockReturnValue(badSubmission as any),
    })
    vi.mocked(Submission.default.findById).mockImplementation(mockFindById)
    vi.mocked(Question.default.find).mockResolvedValue([])

    const result = await gradeSubmission(badSubmission._id.toString())

    // Should still complete but skip missing questions
    expect(result).toBeDefined()
    expect(badSubmission.feedbackGenerated).toBe(true)
  })

  it('should generate overall feedback even if some questions fail', async () => {
    // Mock a failing question grading
    const aiEvaluator = await import('@/lib/aiEvaluator')
    vi.mocked(aiEvaluator.gradeResponse).mockRejectedValueOnce(new Error('AI service error'))

    const result = await gradeSubmission(testSubmission._id.toString())

    // Should still generate overall feedback
    expect(result.overallFeedback).toBeDefined()
    expect(testSubmission.feedbackGenerated).toBe(true)
  })

  it('should include all question types in overall feedback analysis', async () => {
    const result = await gradeSubmission(testSubmission._id.toString())

    // Verify that different question types are represented
    const questionTypes = new Set(
      testSubmission.responses.map((r: any) => {
        const q = mockQuestions.find(tq => tq._id.toString() === r.questionId.toString())
        return q?.type
      })
    )

    expect(questionTypes.size).toBeGreaterThan(1) // Should have multiple question types
    expect(result.overallFeedback?.hrSummary).toContain('Candidate')
  })

  it('should calculate percentage correctly', async () => {
    const result = await gradeSubmission(testSubmission._id.toString())

    const expectedPercentage = Math.round((result.totalScore / result.maxTotalScore) * 100)
    expect(result.percentage).toBe(expectedPercentage)
    expect(result.overallFeedback?.overallScore).toBe(expectedPercentage)
  })
})

