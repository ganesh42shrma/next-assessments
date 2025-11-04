import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest'
import mongoose from 'mongoose'

// Mock auth
vi.mock('next-auth/jwt', () => ({
  getToken: vi.fn().mockResolvedValue({
    sub: 'user1',
    role: 'user',
    email: 'user@test.com',
  }),
}))

// Mock database
vi.mock('@/lib/db', () => ({
  default: vi.fn().mockResolvedValue(undefined),
}))

const mockSubmission = {
  _id: new mongoose.Types.ObjectId(),
  user: { _id: 'user1', name: 'Test User', email: 'user@test.com' },
  assignment: { _id: 'assign1', title: 'Test Assessment', duration: 60 },
  responses: [
    {
      questionId: new mongoose.Types.ObjectId(),
      answer: 'Test answer',
      score: 8,
      aiFeedback: {
        correctness: 'Correct',
        rationale: 'Good answer with clear explanation',
        suggestions: ['Add more examples', 'Expand on key points'],
        userImprovementTips: ['Focus on clarity', 'Provide examples'],
        flaggedIssues: [],
      },
    },
  ],
  overallFeedback: {
    userFeedback: 'Great job! You demonstrated strong understanding.',
    strengths: ['Clear communication', 'Good structure'],
    weaknesses: ['Could use more examples'],
    recommendations: ['Continue practicing'],
  },
  submittedAt: new Date(),
  totalScore: 8,
  maxTotalScore: 10,
}

const mockQuestions = [
  {
    _id: mockSubmission.responses[0].questionId,
    prompt: 'What is React?',
    type: 'short',
    maxScore: 10,
  },
]

vi.mock('@/models/Submission', () => ({
  default: {
    findById: vi.fn(),
  },
}))

vi.mock('@/models/Question', () => ({
  default: {
    find: vi.fn(),
  },
}))

describe('Submission View API - AI Feedback E2E Tests', () => {
  beforeEach(async () => {
    vi.clearAllMocks()
  })

  afterEach(() => {
    vi.clearAllMocks()
  })

  describe('GET /api/submissions/[id] - Candidate View', () => {
    it('should return AI feedback for candidates (fix for issue #4)', async () => {
      const { getToken } = await import('next-auth/jwt')
      vi.mocked(getToken).mockResolvedValue({
        sub: 'user1',
        role: 'user',
      } as any)

      const Submission = await import('@/models/Submission')
      const Question = await import('@/models/Question')

      vi.mocked(Submission.default.findById).mockReturnValue({
        populate: vi.fn().mockReturnValue({
          populate: vi.fn().mockReturnValue({
            lean: vi.fn().mockResolvedValue(mockSubmission),
          }),
        }),
      } as any)
      vi.mocked(Question.default.find).mockReturnValue({
        lean: vi.fn().mockResolvedValue(mockQuestions),
      } as any)

      const { GET } = await import('@/app/api/submissions/[id]/route')
      const mockRequest = new Request('http://localhost/api/submissions/sub1')
      const response = await GET(mockRequest as any, {
        params: Promise.resolve({ id: 'sub1' }),
      })
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data.submission).toBeDefined()
      
      // Verify AI feedback is included for candidates
      const responseData = data.submission.responses[0]
      expect(responseData.aiFeedback).toBeDefined()
      expect(responseData.aiFeedback.rationale).toBeDefined()
      expect(responseData.aiFeedback.suggestions).toBeDefined()
      expect(responseData.aiFeedback.userImprovementTips).toBeDefined()
      
      // Verify overallFeedback is included
      expect(data.submission.overallFeedback).toBeDefined()
      expect(data.submission.overallFeedback.userFeedback).toBeDefined()
      expect(data.submission.overallFeedback.strengths).toBeDefined()
      expect(data.submission.overallFeedback.recommendations).toBeDefined()
    })

    it('should hide score and AI insights from candidates', async () => {
      const { getToken } = await import('next-auth/jwt')
      vi.mocked(getToken).mockResolvedValue({
        sub: 'user1',
        role: 'user',
      } as any)

      const Submission = await import('@/models/Submission')
      const Question = await import('@/models/Question')

      vi.mocked(Submission.default.findById).mockReturnValue({
        populate: vi.fn().mockReturnValue({
          populate: vi.fn().mockReturnValue({
            lean: vi.fn().mockResolvedValue(mockSubmission),
          }),
        }),
      } as any)
      vi.mocked(Question.default.find).mockReturnValue({
        lean: vi.fn().mockResolvedValue(mockQuestions),
      } as any)

      const { GET } = await import('@/app/api/submissions/[id]/route')
      const mockRequest = new Request('http://localhost/api/submissions/sub1')
      const response = await GET(mockRequest as any, {
        params: Promise.resolve({ id: 'sub1' }),
      })
      const data = await response.json()

      expect(response.status).toBe(200)
      
      // Verify score is hidden
      expect(data.submission.totalScore).toBeUndefined()
      expect(data.submission.responses[0].score).toBeUndefined()
      
      // Verify AI insights are hidden
      expect(data.submission.responses[0].aiFeedback.insights).toBeUndefined()
      expect(data.submission.responses[0].aiInput).toBeUndefined()
      
      // Verify HR summary is hidden from overallFeedback
      expect(data.submission.overallFeedback.hrSummary).toBeUndefined()
    })
  })

  describe('GET /api/submissions/[id] - Admin/HR View', () => {
    it('should return full AI grading data for admin (fix for issue #3)', async () => {
      const { getToken } = await import('next-auth/jwt')
      vi.mocked(getToken).mockResolvedValue({
        sub: 'admin1',
        role: 'admin',
      } as any)

      const Submission = await import('@/models/Submission')
      const Question = await import('@/models/Question')

      const adminSubmission = {
        ...mockSubmission,
        responses: [
          {
            ...mockSubmission.responses[0],
            aiInput: {
              model: 'codellama/CodeLlama-7b-Instruct-hf',
              prompt: 'Grade this answer...',
            },
            aiFeedback: {
              ...mockSubmission.responses[0].aiFeedback,
              insights: {
                rubricCoverage: { mustIncludeCovered: 0.8, keywordMatches: 5 },
                strengths: ['Clear structure'],
                weaknesses: ['Needs examples'],
              },
            },
          },
        ],
      }

      vi.mocked(Submission.default.findById).mockReturnValue({
        populate: vi.fn().mockReturnValue({
          populate: vi.fn().mockReturnValue({
            lean: vi.fn().mockResolvedValue(adminSubmission),
          }),
        }),
      } as any)
      vi.mocked(Question.default.find).mockReturnValue({
        lean: vi.fn().mockResolvedValue(mockQuestions),
      } as any)

      const { GET } = await import('@/app/api/submissions/[id]/route')
      const mockRequest = new Request('http://localhost/api/submissions/sub1')
      const response = await GET(mockRequest as any, {
        params: Promise.resolve({ id: 'sub1' }),
      })
      const data = await response.json()

      expect(response.status).toBe(200)
      
      // Verify full data is visible to admin
      expect(data.submission.totalScore).toBeDefined()
      expect(data.submission.responses[0].score).toBeDefined()
      expect(data.submission.responses[0].aiInput).toBeDefined()
      expect(data.submission.responses[0].aiFeedback.insights).toBeDefined()
    })
  })
})

