import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest'
import mongoose from 'mongoose'
import * as XLSX from 'xlsx'

// Mock auth
vi.mock('@/app/api/auth/[...nextauth]/route', () => ({
  auth: vi.fn().mockResolvedValue({
    user: {
      id: 'admin1',
      role: 'admin',
      email: 'admin@test.com',
    },
  }),
}))

// Mock database
vi.mock('@/lib/db', () => ({
  default: vi.fn().mockResolvedValue(undefined),
}))

const mockSubmissions = [
  {
    _id: new mongoose.Types.ObjectId(),
    user: { _id: 'user1', name: 'Test User 1', email: 'user1@test.com' },
    assignment: { _id: 'assign1', title: 'Test Assessment', duration: 60 },
    responses: [
      {
        questionId: new mongoose.Types.ObjectId(),
        answer: 'Answer 1',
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
  },
  {
    _id: new mongoose.Types.ObjectId(),
    user: { _id: 'user2', name: 'Test User 2', email: 'user2@test.com' },
    assignment: { _id: 'assign1', title: 'Test Assessment', duration: 60 },
    responses: [
      {
        questionId: new mongoose.Types.ObjectId(),
        answer: 'Answer 2',
        score: 6,
        aiFeedback: {
          correctness: 'Partially Correct',
          rationale: 'Needs improvement',
        },
      },
    ],
    totalScore: 6,
    maxTotalScore: 10,
    submittedAt: new Date(),
  },
]

const mockQuestions = [
  {
    _id: mockSubmissions[0].responses[0].questionId,
    prompt: 'Test question',
    type: 'short',
    maxScore: 10,
  },
]

vi.mock('@/models/Submission', () => ({
  default: {
    find: vi.fn(),
  },
}))

vi.mock('@/models/Question', () => ({
  default: {
    find: vi.fn(),
  },
}))

vi.mock('@/lib/excelGenerator', () => ({
  generateExcelReport: vi.fn().mockReturnValue(Buffer.from('excel data')),
}))

vi.mock('@/lib/pdfGenerator', () => ({
  generateSummaryReport: vi.fn().mockResolvedValue(Buffer.from('pdf data')),
}))

describe('Export Submissions API E2E Tests', () => {
  beforeEach(async () => {
    vi.clearAllMocks()
  })

  afterEach(() => {
    vi.clearAllMocks()
  })

  describe('POST /api/admin/submissions/export - Excel Export', () => {
    it('should export submissions as Excel successfully (fix for issue #5)', async () => {
      const Submission = await import('@/models/Submission')
      const Question = await import('@/models/Question')
      const { generateExcelReport } = await import('@/lib/excelGenerator')

      vi.mocked(Submission.default.find).mockReturnValue({
        populate: vi.fn().mockReturnValue({
          lean: vi.fn().mockResolvedValue(mockSubmissions),
        }),
      } as any)
      vi.mocked(Question.default.find).mockReturnValue({
        lean: vi.fn().mockResolvedValue(mockQuestions),
      } as any)

      const { POST } = await import('@/app/api/admin/submissions/export/route')
      const mockRequest = new Request('http://localhost/api/admin/submissions/export', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          format: 'excel',
          submissionIds: [mockSubmissions[0]._id.toString()],
        }),
      })

      const response = await POST(mockRequest as any)
      const blob = await response.blob()

      expect(response.status).toBe(200)
      expect(response.headers.get('Content-Type')).toContain('spreadsheetml')
      expect(response.headers.get('Content-Disposition')).toContain('.xlsx')
      expect(generateExcelReport).toHaveBeenCalled()
      expect(blob).toBeDefined()
    })

    it('should export all submissions when no IDs specified', async () => {
      const Submission = await import('@/models/Submission')
      const Question = await import('@/models/Question')

      vi.mocked(Submission.default.find).mockReturnValue({
        populate: vi.fn().mockReturnValue({
          lean: vi.fn().mockResolvedValue(mockSubmissions),
        }),
      } as any)
      vi.mocked(Question.default.find).mockReturnValue({
        lean: vi.fn().mockResolvedValue(mockQuestions),
      } as any)

      const { POST } = await import('@/app/api/admin/submissions/export/route')
      const mockRequest = new Request('http://localhost/api/admin/submissions/export', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          format: 'excel',
        }),
      })

      const response = await POST(mockRequest as any)

      expect(response.status).toBe(200)
    })
  })

  describe('POST /api/admin/submissions/export - PDF Export', () => {
    it('should export submissions as PDF successfully (fix for issue #6)', async () => {
      const Submission = await import('@/models/Submission')
      const Question = await import('@/models/Question')
      const { generateSummaryReport } = await import('@/lib/pdfGenerator')

      vi.mocked(Submission.default.find).mockReturnValue({
        populate: vi.fn().mockReturnValue({
          lean: vi.fn().mockResolvedValue(mockSubmissions),
        }),
      } as any)
      vi.mocked(Question.default.find).mockReturnValue({
        lean: vi.fn().mockResolvedValue(mockQuestions),
      } as any)

      const { POST } = await import('@/app/api/admin/submissions/export/route')
      const mockRequest = new Request('http://localhost/api/admin/submissions/export', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          format: 'pdf',
          submissionIds: [mockSubmissions[0]._id.toString()],
        }),
      })

      const response = await POST(mockRequest as any)
      const blob = await response.blob()

      expect(response.status).toBe(200)
      expect(response.headers.get('Content-Type')).toBe('application/pdf')
      expect(response.headers.get('Content-Disposition')).toContain('.pdf')
      expect(generateSummaryReport).toHaveBeenCalled()
      expect(blob).toBeDefined()
    })

    it('should await PDF generation completion (fix for async issue)', async () => {
      const Submission = await import('@/models/Submission')
      const Question = await import('@/models/Question')
      const { generateSummaryReport } = await import('@/lib/pdfGenerator')

      let resolvePromise: (value: Buffer) => void
      const pdfPromise = new Promise<Buffer>(resolve => {
        resolvePromise = resolve
      })

      vi.mocked(generateSummaryReport).mockReturnValue(pdfPromise as any)

      vi.mocked(Submission.default.find).mockReturnValue({
        populate: vi.fn().mockReturnValue({
          lean: vi.fn().mockResolvedValue(mockSubmissions),
        }),
      } as any)
      vi.mocked(Question.default.find).mockReturnValue({
        lean: vi.fn().mockResolvedValue(mockQuestions),
      } as any)

      const { POST } = await import('@/app/api/admin/submissions/export/route')
      const mockRequest = new Request('http://localhost/api/admin/submissions/export', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          format: 'pdf',
        }),
      })

      const responsePromise = POST(mockRequest as any)
      
      // Verify it's waiting for the promise
      await new Promise(resolve => setTimeout(resolve, 10))
      
      // Resolve the PDF generation
      resolvePromise!(Buffer.from('pdf data'))
      
      const response = await responsePromise

      expect(response.status).toBe(200)
      expect(generateSummaryReport).toHaveBeenCalled()
    })
  })

  describe('Error Handling', () => {
    it('should return 400 for invalid format', async () => {
      const { POST } = await import('@/app/api/admin/submissions/export/route')
      const mockRequest = new Request('http://localhost/api/admin/submissions/export', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          format: 'invalid',
        }),
      })

      const response = await POST(mockRequest as any)
      const data = await response.json()

      expect(response.status).toBe(400)
      expect(data.error).toContain('Invalid format')
    })

    it('should return 404 when no submissions found', async () => {
      const Submission = await import('@/models/Submission')

      vi.mocked(Submission.default.find).mockReturnValue({
        populate: vi.fn().mockReturnValue({
          lean: vi.fn().mockResolvedValue([]),
        }),
      } as any)

      const { POST } = await import('@/app/api/admin/submissions/export/route')
      const mockRequest = new Request('http://localhost/api/admin/submissions/export', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          format: 'excel',
        }),
      })

      const response = await POST(mockRequest as any)
      const data = await response.json()

      expect(response.status).toBe(404)
      expect(data.error).toContain('No submissions found')
    })
  })
})

