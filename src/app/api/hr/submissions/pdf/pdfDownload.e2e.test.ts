import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest'
import mongoose from 'mongoose'

// Mock auth
vi.mock('next-auth/jwt', () => ({
  getToken: vi.fn().mockResolvedValue({
    sub: 'hr1',
    role: 'hr',
    email: 'hr@test.com',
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
        rationale: 'Good answer',
        suggestions: ['Add examples'],
      },
      judge0Result: {
        status: { id: 3, description: 'Accepted' },
        stdout: 'Output',
      },
    },
  ],
  totalScore: 8,
  maxTotalScore: 10,
  submittedAt: new Date(),
  toObject: vi.fn().mockReturnValue({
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
          rationale: 'Good answer',
        },
      },
    ],
    totalScore: 8,
    maxTotalScore: 10,
    submittedAt: new Date(),
  }),
  populate: vi.fn().mockReturnThis(),
}

const mockQuestions = [
  {
    _id: mockSubmission.responses[0].questionId,
    prompt: 'Test question',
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

vi.mock('@/lib/pdfGenerator', () => ({
  generateAssessmentReport: vi.fn().mockResolvedValue(Buffer.from('pdf content')),
}))

describe('PDF Download API E2E Tests', () => {
  beforeEach(async () => {
    vi.clearAllMocks()
  })

  afterEach(() => {
    vi.clearAllMocks()
  })

  describe('GET /api/hr/submissions/[id]/pdf', () => {
    it('should generate and download PDF successfully (fix for issue #6)', async () => {
      const Submission = await import('@/models/Submission')
      const Question = await import('@/models/Question')
      const { generateAssessmentReport } = await import('@/lib/pdfGenerator')

      vi.mocked(Submission.default.findById).mockReturnValue({
        populate: vi.fn().mockReturnValue(mockSubmission),
      } as any)
      vi.mocked(Question.default.find).mockResolvedValue(mockQuestions as any)

      const { GET } = await import('@/app/api/hr/submissions/[id]/pdf/route')
      const mockRequest = new Request('http://localhost/api/hr/submissions/sub1/pdf')
      const response = await GET(mockRequest as any, {
        params: Promise.resolve({ id: 'sub1' }),
      })
      const blob = await response.blob()

      expect(response.status).toBe(200)
      expect(response.headers.get('Content-Type')).toBe('application/pdf')
      expect(response.headers.get('Content-Disposition')).toContain('.pdf')
      expect(generateAssessmentReport).toHaveBeenCalled()
      expect(blob).toBeDefined()
    })

    it('should await PDF generation completion (fix for async issue)', async () => {
      const Submission = await import('@/models/Submission')
      const Question = await import('@/models/Question')
      const { generateAssessmentReport } = await import('@/lib/pdfGenerator')

      let resolvePromise: (value: Buffer) => void
      const pdfPromise = new Promise<Buffer>(resolve => {
        resolvePromise = resolve
      })

      vi.mocked(generateAssessmentReport).mockReturnValue(pdfPromise as any)

      vi.mocked(Submission.default.findById).mockReturnValue({
        populate: vi.fn().mockReturnValue(mockSubmission),
      } as any)
      vi.mocked(Question.default.find).mockResolvedValue(mockQuestions as any)

      const { GET } = await import('@/app/api/hr/submissions/[id]/pdf/route')
      const mockRequest = new Request('http://localhost/api/hr/submissions/sub1/pdf')
      
      const responsePromise = GET(mockRequest as any, {
        params: Promise.resolve({ id: 'sub1' }),
      })

      // Verify it's waiting for the promise
      await new Promise(resolve => setTimeout(resolve, 10))
      
      // Resolve the PDF generation
      resolvePromise!(Buffer.from('pdf content'))
      
      const response = await responsePromise

      expect(response.status).toBe(200)
      expect(generateAssessmentReport).toHaveBeenCalled()
    })

    it('should return 403 for non-admin/hr users', async () => {
      const { getToken } = await import('next-auth/jwt')
      vi.mocked(getToken).mockResolvedValue({
        sub: 'user1',
        role: 'user',
      } as any)

      const { GET } = await import('@/app/api/hr/submissions/[id]/pdf/route')
      const mockRequest = new Request('http://localhost/api/hr/submissions/sub1/pdf')
      const response = await GET(mockRequest as any, {
        params: Promise.resolve({ id: 'sub1' }),
      })

      expect(response.status).toBe(403)
      const data = await response.json()
      expect(data.error).toContain('Insufficient permissions')
    })

    it('should return 404 if submission not found', async () => {
      const Submission = await import('@/models/Submission')

      vi.mocked(Submission.default.findById).mockReturnValue({
        populate: vi.fn().mockReturnValue(null),
      } as any)

      const { GET } = await import('@/app/api/hr/submissions/[id]/pdf/route')
      const mockRequest = new Request('http://localhost/api/hr/submissions/sub1/pdf')
      const response = await GET(mockRequest as any, {
        params: Promise.resolve({ id: 'sub1' }),
      })

      expect(response.status).toBe(404)
      const data = await response.json()
      expect(data.error).toContain('not found')
    })
  })
})

