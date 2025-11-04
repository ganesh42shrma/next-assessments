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
      answer: JSON.stringify({ language: 'python', code: 'def solution(): return 42' }),
      score: 0,
    },
  ],
  submittedAt: null,
  startedAt: new Date(),
  save: vi.fn().mockResolvedValue(undefined),
  populate: vi.fn().mockReturnThis(),
}

const mockAssignment = {
  _id: 'assign1',
  status: 'active',
  expiresAt: null,
  title: 'Test Assessment',
  duration: 60,
}

vi.mock('@/models/Submission', () => ({
  default: {
    findById: vi.fn(),
  },
}))

vi.mock('@/models/Assignment', () => ({
  default: {
    findById: vi.fn(),
  },
}))

vi.mock('@/lib/gradingService', () => ({
  gradeSubmission: vi.fn().mockResolvedValue({
    submission: mockSubmission,
    totalScore: 85,
    maxTotalScore: 100,
    percentage: 85,
  }),
}))

// Store reference to mocked function
let mockedGradeSubmission: ReturnType<typeof vi.fn>

describe('Submission Submit API E2E Tests', () => {
  beforeEach(async () => {
    vi.clearAllMocks()
  })

  afterEach(() => {
    vi.clearAllMocks()
  })

  describe('POST /api/submissions/[id]/submit', () => {
    it('should submit assessment successfully', async () => {
      const Submission = await import('@/models/Submission')
      const Assignment = await import('@/models/Assignment')

      vi.mocked(Submission.default.findById).mockReturnValue({
        populate: vi.fn().mockReturnValue(mockSubmission),
      } as any)
      vi.mocked(Assignment.default.findById).mockResolvedValue(mockAssignment as any)

      const { POST } = await import('@/app/api/submissions/[id]/submit/route')
      const mockRequest = new Request('http://localhost/api/submissions/submit1/submit', {
        method: 'POST',
      })

      const response = await POST(mockRequest as any, {
        params: Promise.resolve({ id: 'submission1' }),
      })
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data.message).toBe('Assessment submitted successfully')
      expect(mockSubmission.submittedAt).toBeDefined()
      expect(mockSubmission.save).toHaveBeenCalled()
    })

    it('should trigger grading pipeline after submission', async () => {
      const Submission = await import('@/models/Submission')
      const Assignment = await import('@/models/Assignment')

      const submissionWithGrading = {
        ...mockSubmission,
        submittedAt: null,
      }

      vi.mocked(Submission.default.findById).mockReturnValue({
        populate: vi.fn().mockReturnValue(submissionWithGrading),
      } as any)
      vi.mocked(Assignment.default.findById).mockResolvedValue(mockAssignment as any)

      const { POST } = await import('@/app/api/submissions/[id]/submit/route')
      const mockRequest = new Request('http://localhost/api/submissions/submit1/submit', {
        method: 'POST',
      })

      const response = await POST(mockRequest as any, {
        params: Promise.resolve({ id: 'submission1' }),
      })
      const data = await response.json()

      expect(response.status).toBe(200)
      // Verify submission was marked as submitted
      expect(submissionWithGrading.submittedAt).toBeDefined()
      // Verify grading result is included in response
      expect(data.gradingResult).toBeDefined()
    })

    it('should handle coding question submission with JSON format (fix for issue #2)', async () => {
      const Submission = await import('@/models/Submission')
      const Assignment = await import('@/models/Assignment')

      const codingSubmission = {
        ...mockSubmission,
        submittedAt: null, // Ensure not submitted
        responses: [
          {
            questionId: new mongoose.Types.ObjectId(),
            answer: JSON.stringify({ language: 'python', code: 'print("Hello World")' }),
            score: 0,
          },
        ],
      }

      vi.mocked(Submission.default.findById).mockReturnValue({
        populate: vi.fn().mockReturnValue(codingSubmission),
      } as any)
      vi.mocked(Assignment.default.findById).mockResolvedValue(mockAssignment as any)

      const { POST } = await import('@/app/api/submissions/[id]/submit/route')
      const mockRequest = new Request('http://localhost/api/submissions/submit1/submit', {
        method: 'POST',
      })

      const response = await POST(mockRequest as any, {
        params: Promise.resolve({ id: 'submission1' }),
      })

      expect(response.status).toBe(200)
      // Verify that the JSON format is preserved
      const answer = codingSubmission.responses[0].answer
      expect(() => JSON.parse(answer)).not.toThrow()
      const parsed = JSON.parse(answer)
      expect(parsed.language).toBe('python')
      expect(parsed.code).toBeDefined()
    })

    it('should reject submission if already submitted', async () => {
      const Submission = await import('@/models/Submission')
      const alreadySubmitted = {
        ...mockSubmission,
        submittedAt: new Date(),
      }

      vi.mocked(Submission.default.findById).mockReturnValue({
        populate: vi.fn().mockReturnValue(alreadySubmitted),
      } as any)

      const { POST } = await import('@/app/api/submissions/[id]/submit/route')
      const mockRequest = new Request('http://localhost/api/submissions/submit1/submit', {
        method: 'POST',
      })

      const response = await POST(mockRequest as any, {
        params: Promise.resolve({ id: 'submission1' }),
      })

      expect(response.status).toBe(400)
      const data = await response.json()
      expect(data.error).toContain('already submitted')
    })

    it('should reject submission if assignment is inactive', async () => {
      const Submission = await import('@/models/Submission')
      const Assignment = await import('@/models/Assignment')

      const inactiveSubmission = {
        ...mockSubmission,
        submittedAt: null, // Ensure not submitted
      }

      vi.mocked(Submission.default.findById).mockReturnValue({
        populate: vi.fn().mockReturnValue(inactiveSubmission),
      } as any)
      vi.mocked(Assignment.default.findById).mockResolvedValue({
        ...mockAssignment,
        status: 'inactive',
      } as any)

      const { POST } = await import('@/app/api/submissions/[id]/submit/route')
      const mockRequest = new Request('http://localhost/api/submissions/submit1/submit', {
        method: 'POST',
      })

      const response = await POST(mockRequest as any, {
        params: Promise.resolve({ id: 'submission1' }),
      })

      expect(response.status).toBe(400)
      const data = await response.json()
      expect(data.error).toContain('no longer active')
    })
  })
})

