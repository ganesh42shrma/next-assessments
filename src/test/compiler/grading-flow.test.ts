import { describe, it, expect, beforeEach, vi } from 'vitest'
import { NextRequest } from 'next/server'
import connectDB from '@/lib/db'
import Submission from '@/models/Submission'
import Question from '@/models/Question'
import Assignment from '@/models/Assignment'
import { gradeSubmission } from '@/lib/gradingService'

// Mock dependencies
const mockPostFn = vi.hoisted(() => vi.fn())
const mockGetServerAuthToken = vi.hoisted(() => vi.fn())
const mockGradeResponse = vi.hoisted(() => vi.fn())
const mockConnectDB = vi.hoisted(() => vi.fn())
const mockFindOne = vi.hoisted(() => vi.fn())
const mockFindById = vi.hoisted(() => vi.fn())
const mockFind = vi.hoisted(() => vi.fn())
const mockSave = vi.hoisted(() => vi.fn())

vi.mock('axios', () => {
  return {
    default: {
      create: vi.fn(() => ({
        post: mockPostFn,
      })),
    },
  }
})

vi.mock('@/lib/db', () => ({
  default: () => mockConnectDB(),
}))

vi.mock('@/lib/authToken', () => ({
  getServerAuthToken: () => mockGetServerAuthToken(),
}))

vi.mock('@/lib/tenant', () => ({
  getTenantFromRequest: vi.fn(() => Promise.resolve({ organizationId: 'org1' })),
  verifyUserOrganization: vi.fn(),
}))

vi.mock('@/lib/apiLogger', () => ({
  withApiLogger: (handler: any) => handler,
  apiLogger: {
    info: vi.fn(),
    error: vi.fn(),
    debug: vi.fn(),
  },
}))

vi.mock('@/lib/aiEvaluator', () => ({
  gradeResponse: () => mockGradeResponse(),
  createGradingPrompt: vi.fn(() => Promise.resolve('test prompt')),
  generateOverallFeedback: vi.fn(() => Promise.resolve({
    userFeedback: 'Good job',
    hrSummary: 'Candidate performed well',
    strengths: ['Problem solving'],
    weaknesses: ['Code style'],
    recommendations: ['Practice more'],
  })),
}))

vi.mock('@/lib/logger', () => ({
  default: {
    debug: vi.fn(),
    info: vi.fn(),
    error: vi.fn(),
    warn: vi.fn(),
  },
}))

vi.mock('@/lib/logging', () => ({
  logInfo: vi.fn(),
  logError: vi.fn(),
  logWarn: vi.fn(),
}))

// Set environment variables
process.env.JUDGE0_API_KEY = 'test-api-key'
process.env.JUDGE0_API_BASE_URL = 'https://api.judge0.com'

// Mock Mongoose models
vi.mock('@/models/Submission', () => ({
  default: {
    findOne: () => mockFindOne(),
    findById: () => mockFindById(),
  },
}))

vi.mock('@/models/Question', () => ({
  default: {
    find: () => mockFind(),
  },
}))

vi.mock('@/models/Assignment', () => ({
  default: {
    findById: () => mockFindById(),
  },
}))

describe('Grading Flow Tests - Submission → Grading → Storage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockConnectDB.mockResolvedValue(undefined)
    mockGetServerAuthToken.mockResolvedValue({
      sub: 'user1',
      email: 'test@example.com',
    })
    mockGradeResponse.mockResolvedValue({
      correctness: 'Correct',
      score: 10,
      feedback: 'Good solution',
    })
  })

  describe('Submission Endpoint', () => {
    it('should accept submission and trigger background grading', async () => {
      const mockSubmission = {
        _id: 'sub1',
        user: { _id: 'user1', name: 'Test User', email: 'test@example.com' },
        assignment: { _id: 'ass1', title: 'Test Assignment', duration: 60 },
        responses: [
          {
            questionId: 'q1',
            answer: JSON.stringify({ language: 'python', code: 'print("Hello")' }),
            score: 0,
          },
        ],
        submittedAt: null,
        markModified: vi.fn(),
        save: vi.fn().mockResolvedValue(undefined),
        populate: vi.fn().mockReturnThis(),
      }

      const mockAssignment = {
        _id: 'ass1',
        status: 'active',
        expiresAt: null,
      }

      mockFindOne.mockReturnValue({
        populate: vi.fn().mockResolvedValue(mockSubmission),
      })

      mockFindById.mockResolvedValue(mockAssignment)

      const { POST } = await import('@/app/api/submissions/[id]/submit/route')

      const request = new NextRequest('http://localhost/api/submissions/sub1/submit', {
        method: 'POST',
        body: JSON.stringify({
          reason: 'completed',
          timeRemaining: 0,
        }),
      })

      const response = await POST(request, { params: Promise.resolve({ id: 'sub1' }) })
      const data = await response.json()

      expect(response.status).toBe(202)
      expect(data.status).toBe('processing')
      expect(data.message).toContain('submitted successfully')
      expect(mockSubmission.save).toHaveBeenCalled()
    })

    it('should reject submission if already submitted', async () => {
      const mockSubmission = {
        _id: 'sub1',
        user: { _id: 'user1' },
        assignment: { _id: 'ass1' },
        submittedAt: new Date(),
        populate: vi.fn().mockReturnThis(),
      }

      mockFindOne.mockReturnValue({
        populate: vi.fn().mockResolvedValue(mockSubmission),
      })

      const { POST } = await import('@/app/api/submissions/[id]/submit/route')

      const request = new NextRequest('http://localhost/api/submissions/sub1/submit', {
        method: 'POST',
        body: JSON.stringify({ reason: 'completed' }),
      })

      const response = await POST(request, { params: Promise.resolve({ id: 'sub1' }) })
      const data = await response.json()

      expect(response.status).toBe(400)
      expect(data.error).toContain('already submitted')
    })
  })

  describe('Grading Service', () => {
    it('should grade code questions with test cases', async () => {
      const mockSubmission = {
        _id: 'sub1',
        user: { _id: 'user1', name: 'Test', email: 'test@example.com' },
        assignment: { _id: 'ass1', title: 'Test' },
        responses: [
          {
            questionId: 'q1',
            answer: JSON.stringify({
              language: 'python',
              code: 'def square(n): return n * n',
            }),
            score: 0,
            markModified: vi.fn(),
          },
        ],
        maxTotalScore: 10,
        totalScore: 0,
        feedbackGenerated: false,
        markModified: vi.fn(),
        save: vi.fn().mockResolvedValue(undefined),
        populate: vi.fn().mockReturnThis(),
      }

      const mockQuestion = {
        _id: 'q1',
        type: 'code',
        language: 'python',
        maxScore: 10,
        prompt: 'Write a function to square a number',
        codeConfigs: [
          {
            language: 'python',
            testCases: [
              { input: '2', expectedOutput: '4', isHidden: false },
              { input: '3', expectedOutput: '9', isHidden: false },
            ],
          },
        ],
      }

      mockFindById.mockResolvedValue(mockSubmission)
      mockFind.mockResolvedValue([mockQuestion])

      mockPostFn
        .mockResolvedValueOnce({
          data: {
            stdout: '4',
            status: { id: 3, description: 'Accepted' },
            time: '0.001',
          },
        })
        .mockResolvedValueOnce({
          data: {
            stdout: '9',
            status: { id: 3, description: 'Accepted' },
            time: '0.001',
          },
        })

      const result = await gradeSubmission('sub1')

      expect(result.totalScore).toBe(10)
      expect(result.maxTotalScore).toBe(10)
      expect(mockSubmission.save).toHaveBeenCalled()
    })

    it('should grade multiple question types', async () => {
      const mockSubmission = {
        _id: 'sub1',
        user: { _id: 'user1' },
        assignment: { _id: 'ass1', title: 'Test' },
        responses: [
          {
            questionId: 'q1',
            answer: 'A',
            score: 0,
            markModified: vi.fn(),
          },
          {
            questionId: 'q2',
            answer: JSON.stringify({ language: 'python', code: 'print("Hello")' }),
            score: 0,
            markModified: vi.fn(),
          },
        ],
        maxTotalScore: 20,
        totalScore: 0,
        feedbackGenerated: false,
        markModified: vi.fn(),
        save: vi.fn().mockResolvedValue(undefined),
        populate: vi.fn().mockReturnThis(),
      }

      const mockQuestions = [
        {
          _id: 'q1',
          type: 'mcq',
          maxScore: 10,
          answerKey: 'A',
          prompt: 'What is 2+2?',
        },
        {
          _id: 'q2',
          type: 'code',
          language: 'python',
          maxScore: 10,
          answerKey: 'Hello',
          prompt: 'Print Hello',
          codeConfigs: [],
        },
      ]

      mockFindById.mockResolvedValue(mockSubmission)
      mockFind.mockResolvedValue(mockQuestions)

      mockPostFn.mockResolvedValue({
        data: {
          stdout: 'Hello',
          status: { id: 3, description: 'Accepted' },
          time: '0.001',
        },
      })

      const result = await gradeSubmission('sub1')

      expect(result.totalScore).toBe(20) // Both correct
      expect(mockSubmission.responses[0].score).toBe(10)
      expect(mockSubmission.responses[1].score).toBe(10)
    })

    it('should calculate partial scores correctly', async () => {
      const mockSubmission = {
        _id: 'sub1',
        user: { _id: 'user1' },
        assignment: { _id: 'ass1', title: 'Test' },
        responses: [
          {
            questionId: 'q1',
            answer: JSON.stringify({
              language: 'python',
              code: 'def square(n): return n * n if n < 3 else 0',
            }),
            score: 0,
            markModified: vi.fn(),
          },
        ],
        maxTotalScore: 10,
        totalScore: 0,
        feedbackGenerated: false,
        markModified: vi.fn(),
        save: vi.fn().mockResolvedValue(undefined),
        populate: vi.fn().mockReturnThis(),
      }

      const mockQuestion = {
        _id: 'q1',
        type: 'code',
        language: 'python',
        maxScore: 10,
        codeConfigs: [
          {
            language: 'python',
            testCases: [
              { input: '2', expectedOutput: '4', isHidden: false },
              { input: '3', expectedOutput: '9', isHidden: false },
            ],
          },
        ],
      }

      mockFindById.mockResolvedValue(mockSubmission)
      mockFind.mockResolvedValue([mockQuestion])

      mockPostFn
        .mockResolvedValueOnce({
          data: {
            stdout: '4',
            status: { id: 3, description: 'Accepted' },
            time: '0.001',
          },
        })
        .mockResolvedValueOnce({
          data: {
            stdout: '0',
            status: { id: 3, description: 'Accepted' },
            time: '0.001',
          },
        })

      const result = await gradeSubmission('sub1')

      expect(result.totalScore).toBe(5) // 1 out of 2 tests passed
    })

    it('should generate overall feedback', async () => {
      const mockSubmission = {
        _id: 'sub1',
        user: { _id: 'user1' },
        assignment: { _id: 'ass1', title: 'Test Assignment' },
        responses: [
          {
            questionId: 'q1',
            answer: 'A',
            score: 10,
            markModified: vi.fn(),
          },
        ],
        maxTotalScore: 10,
        totalScore: 0,
        feedbackGenerated: false,
        markModified: vi.fn(),
        save: vi.fn().mockResolvedValue(undefined),
        populate: vi.fn().mockReturnThis(),
      }

      const mockQuestion = {
        _id: 'q1',
        type: 'mcq',
        maxScore: 10,
        prompt: 'Test question',
      }

      mockFindById.mockResolvedValue(mockSubmission)
      mockFind.mockResolvedValue([mockQuestion])

      const result = await gradeSubmission('sub1')

      expect(result.overallFeedback).toBeDefined()
      expect(result.overallFeedback.userFeedback).toBeDefined()
      expect(result.overallFeedback.hrSummary).toBeDefined()
    })

    it('should not re-grade already graded submissions', async () => {
      const mockSubmission = {
        _id: 'sub1',
        user: { _id: 'user1' },
        assignment: { _id: 'ass1' },
        responses: [],
        feedbackGenerated: true,
        populate: vi.fn().mockReturnThis(),
      }

      mockFindById.mockResolvedValue(mockSubmission)

      await expect(gradeSubmission('sub1')).rejects.toThrow('already graded')
    })

    it('should handle grading errors gracefully', async () => {
      const mockSubmission = {
        _id: 'sub1',
        user: { _id: 'user1' },
        assignment: { _id: 'ass1', title: 'Test' },
        responses: [
          {
            questionId: 'q1',
            answer: JSON.stringify({
              language: 'python',
              code: 'def square(n): return n * n',
            }),
            score: 0,
            markModified: vi.fn(),
          },
        ],
        maxTotalScore: 10,
        totalScore: 0,
        feedbackGenerated: false,
        markModified: vi.fn(),
        save: vi.fn().mockResolvedValue(undefined),
        populate: vi.fn().mockReturnThis(),
      }

      const mockQuestion = {
        _id: 'q1',
        type: 'code',
        language: 'python',
        maxScore: 10,
        codeConfigs: [
          {
            language: 'python',
            testCases: [
              { input: '2', expectedOutput: '4', isHidden: false },
            ],
          },
        ],
      }

      mockFindById.mockResolvedValue(mockSubmission)
      mockFind.mockResolvedValue([mockQuestion])

      mockPostFn.mockRejectedValue(new Error('Judge0 API error'))

      // Should not throw, but handle error gracefully
      await expect(gradeSubmission('sub1')).rejects.toThrow()
    })
  })

  describe('Score Storage', () => {
    it('should save scores to submission', async () => {
      const mockSubmission = {
        _id: 'sub1',
        user: { _id: 'user1' },
        assignment: { _id: 'ass1', title: 'Test' },
        responses: [
          {
            questionId: 'q1',
            answer: 'A',
            score: 0,
            markModified: vi.fn(),
          },
        ],
        maxTotalScore: 10,
        totalScore: 0,
        feedbackGenerated: false,
        markModified: vi.fn(),
        save: vi.fn().mockResolvedValue(undefined),
        populate: vi.fn().mockReturnThis(),
      }

      const mockQuestion = {
        _id: 'q1',
        type: 'mcq',
        maxScore: 10,
        answerKey: 'A',
      }

      mockFindById.mockResolvedValue(mockSubmission)
      mockFind.mockResolvedValue([mockQuestion])

      await gradeSubmission('sub1')

      expect(mockSubmission.totalScore).toBe(10)
      expect(mockSubmission.responses[0].score).toBe(10)
      expect(mockSubmission.feedbackGenerated).toBe(true)
      expect(mockSubmission.save).toHaveBeenCalled()
    })
  })
})

