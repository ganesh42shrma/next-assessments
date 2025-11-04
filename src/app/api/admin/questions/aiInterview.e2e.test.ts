import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest'
import mongoose from 'mongoose'

// Mock auth
vi.mock('next-auth/jwt', () => ({
  getToken: vi.fn().mockResolvedValue({
    sub: 'admin1',
    role: 'admin',
    email: 'admin@test.com',
  }),
}))

// Mock database
vi.mock('@/lib/db', () => ({
  default: vi.fn().mockResolvedValue(undefined),
}))

const mockQuestion = {
  _id: new mongoose.Types.ObjectId(),
  type: 'ai-interview',
  prompt: 'Tell me about yourself',
  title: 'Introduction Interview',
  maxScore: 100,
  aiInterviewConfig: {
    interviewType: 'behavioral',
    durationMinutes: 5,
    customPrompt: null,
  },
  rubric: {
    keywords: ['experience', 'skills'],
    mustInclude: ['background'],
  },
  save: vi.fn().mockResolvedValue(undefined),
}

vi.mock('@/models/Question', () => {
  const mockInstance = {
    _id: new mongoose.Types.ObjectId(),
    type: 'ai-interview',
    prompt: '',
    title: '',
    maxScore: 100,
    aiInterviewConfig: {},
    rubric: {},
    createdBy: '',
    save: vi.fn().mockResolvedValue(undefined),
    populate: vi.fn().mockResolvedValue(undefined),
  }
  
  const MockQuestion = vi.fn().mockImplementation(function(this: any, data: any) {
    Object.assign(this, mockInstance, data)
    this.save = vi.fn().mockResolvedValue(this)
    this.populate = vi.fn().mockResolvedValue(this)
    return this
  })
  
  return {
    default: MockQuestion,
  }
})

describe('AI Interview Question Creation E2E Tests', () => {
  beforeEach(async () => {
    vi.clearAllMocks()
  })

  afterEach(() => {
    vi.clearAllMocks()
  })

  describe('POST /api/questions - AI Interview Creation', () => {
    it('should create AI interview question successfully (fix for issue #7)', async () => {
      const { POST } = await import('@/app/api/questions/route')
      const mockRequest = new Request('http://localhost/api/questions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'ai-interview',
          prompt: 'Tell me about yourself',
          title: 'Introduction Interview',
          maxScore: 100,
          aiInterviewConfig: {
            interviewType: 'behavioral',
            durationMinutes: 5,
          },
          rubric: {
            keywords: ['experience'],
            mustInclude: ['background'],
          },
        }),
      })

      const response = await POST(mockRequest as any)
      const data = await response.json()

      expect(response.status).toBe(201)
      expect(data.question).toBeDefined()
      expect(data.question.type).toBe('ai-interview')
      expect(data.question.aiInterviewConfig).toBeDefined()
      expect(data.question.aiInterviewConfig.interviewType).toBe('behavioral')
    })

    it('should support all interview types (technical, behavioral, mixed, custom)', async () => {
      const types = ['technical', 'behavioral', 'mixed', 'custom']

      for (const type of types) {
        vi.clearAllMocks()
        const { POST } = await import('@/app/api/questions/route')
        const mockRequest = new Request('http://localhost/api/questions', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            type: 'ai-interview',
            prompt: 'Test prompt',
            title: `Test ${type} interview`,
            maxScore: 100,
            aiInterviewConfig: {
              interviewType: type,
              durationMinutes: 5,
              customPrompt: type === 'custom' ? 'Custom prompt here' : null,
            },
          }),
        })

        const response = await POST(mockRequest as any)
        const data = await response.json()

        expect(response.status).toBe(201)
        expect(data.question.aiInterviewConfig.interviewType).toBe(type)
        if (type === 'custom') {
          expect(data.question.aiInterviewConfig.customPrompt).toBeDefined()
        }
      }
    })

    it('should validate required fields for AI interview', async () => {
      const { POST } = await import('@/app/api/questions/route')
      const mockRequest = new Request('http://localhost/api/questions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'ai-interview',
          // Missing prompt and title
          maxScore: 100,
        }),
      })

      const response = await POST(mockRequest as any)

      expect(response.status).toBe(400)
    })

    it('should save aiInterviewConfig with correct structure', async () => {
      const { POST } = await import('@/app/api/questions/route')
      const mockRequest = new Request('http://localhost/api/questions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'ai-interview',
          prompt: 'Test prompt',
          title: 'Test Interview',
          maxScore: 100,
          aiInterviewConfig: {
            interviewType: 'mixed',
            durationMinutes: 10,
          },
        }),
      })

      const response = await POST(mockRequest as any)
      const data = await response.json()

      expect(response.status).toBe(201)
      expect(data.question.aiInterviewConfig).toBeDefined()
      expect(data.question.aiInterviewConfig.interviewType).toBe('mixed')
      expect(data.question.aiInterviewConfig.durationMinutes).toBe(10)
    })
  })
})

