import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest'
import mongoose from 'mongoose'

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

const mockPrompt = {
  _id: new mongoose.Types.ObjectId(),
  type: 'grading_prompt',
  title: 'Grading Prompt',
  description: 'Prompt for grading answers',
  prompt: 'You are an expert grader. Grade the following answer...',
  variables: ['questionPrompt', 'answer', 'maxScore'],
  isActive: true,
  version: 1,
  updatedBy: 'admin1',
  save: vi.fn().mockResolvedValue(undefined),
}

vi.mock('@/models/Prompt', () => ({
  default: {
    findOne: vi.fn(),
    find: vi.fn(),
    create: vi.fn(),
  },
}))

describe('Prompts API E2E Tests', () => {
  beforeEach(async () => {
    vi.clearAllMocks()
  })

  afterEach(() => {
    vi.clearAllMocks()
  })

  describe('GET /api/admin/prompts', () => {
    beforeEach(async () => {
      // Ensure auth is mocked
      const auth = await import('@/app/api/auth/[...nextauth]/route')
      vi.mocked(auth.auth).mockResolvedValue({
        user: {
          id: 'admin1',
          role: 'admin',
          email: 'admin@test.com',
        },
      } as any)
    })

    it('should fetch all prompts successfully', async () => {
      const Prompt = await import('@/models/Prompt')
      vi.mocked(Prompt.default.find).mockReturnValue({
        sort: vi.fn().mockReturnValue({
          lean: vi.fn().mockResolvedValue([mockPrompt]),
        }),
      } as any)

      // Simulate API call
      const { GET } = await import('@/app/api/admin/prompts/route')
      const mockRequest = new Request('http://localhost/api/admin/prompts')
      const response = await GET(mockRequest as any)
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data.prompts).toBeDefined()
      expect(Array.isArray(data.prompts)).toBe(true)
    })

    it('should return 401 if not authenticated', async () => {
      const auth = await import('@/app/api/auth/[...nextauth]/route')
      vi.mocked(auth.auth).mockResolvedValue(null)

      const { GET } = await import('@/app/api/admin/prompts/route')
      const mockRequest = new Request('http://localhost/api/admin/prompts')
      const response = await GET(mockRequest as any)

      expect(response.status).toBe(401)
    })
  })

  describe('POST /api/admin/prompts', () => {
    beforeEach(async () => {
      // Ensure auth is mocked for each test
      const auth = await import('@/app/api/auth/[...nextauth]/route')
      vi.mocked(auth.auth).mockResolvedValue({
        user: {
          id: 'admin1',
          role: 'admin',
          email: 'admin@test.com',
        },
      } as any)
    })

    it('should create a new prompt successfully', async () => {
      const Prompt = await import('@/models/Prompt')
      vi.mocked(Prompt.default.findOne).mockResolvedValue(null)
      vi.mocked(Prompt.default.create).mockResolvedValue(mockPrompt as any)

      const { POST } = await import('@/app/api/admin/prompts/route')
      const mockRequest = new Request('http://localhost/api/admin/prompts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'grading_prompt',
          title: 'New Grading Prompt',
          description: 'Test prompt',
          prompt: 'Test prompt content',
          variables: ['var1', 'var2'],
        }),
      })

      const response = await POST(mockRequest as any)
      const data = await response.json()

      expect(response.status).toBe(201)
      expect(data.prompt).toBeDefined()
      expect(Prompt.default.create).toHaveBeenCalled()
    })

    it('should update existing prompt if type already exists', async () => {
      const Prompt = await import('@/models/Prompt')
      const existingPrompt = {
        ...mockPrompt,
        title: 'Old Title',
        version: 1,
        save: vi.fn().mockResolvedValue(undefined),
      }
      vi.mocked(Prompt.default.findOne).mockResolvedValue(existingPrompt as any)

      const { POST } = await import('@/app/api/admin/prompts/route')
      const mockRequest = new Request('http://localhost/api/admin/prompts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'grading_prompt',
          title: 'Updated Title',
          prompt: 'Updated prompt content',
        }),
      })

      const response = await POST(mockRequest as any)
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(existingPrompt.title).toBe('Updated Title')
      expect(existingPrompt.version).toBe(2)
      expect(existingPrompt.save).toHaveBeenCalled()
    })
  })

  describe('PUT /api/admin/prompts/[type]', () => {
    beforeEach(async () => {
      // Ensure auth is mocked for each test
      const auth = await import('@/app/api/auth/[...nextauth]/route')
      vi.mocked(auth.auth).mockResolvedValue({
        user: {
          id: 'admin1',
          role: 'admin',
          email: 'admin@test.com',
        },
      } as any)
    })

    it('should update existing prompt', async () => {
      const Prompt = await import('@/models/Prompt')
      const existingPrompt = {
        ...mockPrompt,
        version: 1,
        save: vi.fn().mockResolvedValue(undefined),
      }
      vi.mocked(Prompt.default.findOne).mockResolvedValue(existingPrompt as any)

      const { PUT } = await import('@/app/api/admin/prompts/[type]/route')
      const mockRequest = new Request('http://localhost/api/admin/prompts/grading_prompt', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: 'Updated Title',
          prompt: 'Updated prompt',
        }),
      })

      const response = await PUT(mockRequest as any, {
        params: Promise.resolve({ type: 'grading_prompt' }),
      })
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(existingPrompt.title).toBe('Updated Title')
      expect(existingPrompt.version).toBe(2)
      expect(existingPrompt.save).toHaveBeenCalled()
    })

    it('should create prompt if it does not exist (fix for issue #1)', async () => {
      const Prompt = await import('@/models/Prompt')
      vi.mocked(Prompt.default.findOne).mockResolvedValue(null)
      vi.mocked(Prompt.default.create).mockResolvedValue(mockPrompt as any)

      const { PUT } = await import('@/app/api/admin/prompts/[type]/route')
      const mockRequest = new Request('http://localhost/api/admin/prompts/new_prompt_type', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: 'New Prompt',
          prompt: 'New prompt content',
        }),
      })

      const response = await PUT(mockRequest as any, {
        params: Promise.resolve({ type: 'new_prompt_type' }),
      })
      const data = await response.json()

      expect(response.status).toBe(201)
      expect(Prompt.default.create).toHaveBeenCalled()
      expect(data.prompt).toBeDefined()
    })

    it('should return 400 if prompt or title is missing', async () => {
      const Prompt = await import('@/models/Prompt')
      vi.mocked(Prompt.default.findOne).mockResolvedValue(null)

      const { PUT } = await import('@/app/api/admin/prompts/[type]/route')
      const mockRequest = new Request('http://localhost/api/admin/prompts/grading_prompt', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: '', // Missing title
        }),
      })

      const response = await PUT(mockRequest as any, {
        params: Promise.resolve({ type: 'grading_prompt' }),
      })

      expect(response.status).toBe(400)
    })
  })

  describe('Integration with promptService', () => {
    it('should retrieve prompt from database when available', async () => {
      const Prompt = await import('@/models/Prompt')
      const promptWithVariables = {
        ...mockPrompt,
        prompt: 'Grade this question: {{questionPrompt}}\nAnswer: {{answer}}\nMax score: {{maxScore}}',
      }
      vi.mocked(Prompt.default.findOne).mockResolvedValue(promptWithVariables as any)

      const { getPrompt } = await import('@/lib/promptService')
      const prompt = await getPrompt('grading_prompt', {
        questionPrompt: 'Test question',
        answer: 'Test answer',
        maxScore: 10,
      })

      expect(prompt).toBeDefined()
      expect(prompt).toContain('Test question')
      expect(prompt).toContain('Test answer')
      expect(prompt).toContain('10')
    })

    it('should fallback to default prompt if not in database', async () => {
      const Prompt = await import('@/models/Prompt')
      vi.mocked(Prompt.default.findOne).mockResolvedValue(null)

      const { getPrompt } = await import('@/lib/promptService')
      const prompt = await getPrompt('grading_prompt', {
        questionPrompt: 'Test question',
        answer: 'Test answer',
        maxScore: 10,
      })

      expect(prompt).toBeDefined()
      expect(prompt.length).toBeGreaterThan(0)
    })
  })
})

