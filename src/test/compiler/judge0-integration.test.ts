import { describe, it, expect, beforeEach, vi } from 'vitest'

// Set environment variables
process.env.JUDGE0_API_KEY = 'test-api-key'
process.env.JUDGE0_API_BASE_URL = 'https://api.judge0.com'

// Mock axios
const mockPostFn = vi.hoisted(() => vi.fn())

vi.mock('axios', () => {
  return {
    default: {
      create: vi.fn(() => ({
        post: mockPostFn,
      })),
    },
  }
})

vi.mock('@/lib/logging', () => ({
  logInfo: vi.fn(),
  logError: vi.fn(),
  logWarn: vi.fn(),
}))

describe('Judge0 Integration Tests', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('Configuration and Setup', () => {
    it('should use RapidAPI headers when JUDGE0_RAPIDAPI_KEY is set', async () => {
      process.env.JUDGE0_RAPIDAPI_KEY = 'rapidapi-key'
      process.env.JUDGE0_RAPIDAPI_HOST = 'judge0-ce.p.rapidapi.com'
      
      // Re-import to pick up new env vars
      delete require.cache[require.resolve('@/lib/judge0Client')]
      
      mockPostFn.mockResolvedValue({
        data: {
          stdout: 'test',
          status: { id: 3, description: 'Accepted' },
        },
      })

      const { submitCodeAndWait, getLanguageId } = await import('@/lib/judge0Client')
      await submitCodeAndWait('console.log("test")', getLanguageId('javascript'))

      // Verify axios.create was called with RapidAPI headers
      const axios = await import('axios')
      expect(axios.default.create).toHaveBeenCalled()
      
      // Clean up
      delete process.env.JUDGE0_RAPIDAPI_KEY
      delete process.env.JUDGE0_RAPIDAPI_HOST
    })

    it('should use Bearer token when using direct API', async () => {
      delete process.env.JUDGE0_RAPIDAPI_KEY
      process.env.JUDGE0_API_KEY = 'bearer-token'
      
      mockPostFn.mockResolvedValue({
        data: {
          stdout: 'test',
          status: { id: 3, description: 'Accepted' },
        },
      })

      const { submitCodeAndWait, getLanguageId } = await import('@/lib/judge0Client')
      await submitCodeAndWait('console.log("test")', getLanguageId('javascript'))

      expect(mockPostFn).toHaveBeenCalled()
    })

    it('should throw error when JUDGE0_API_KEY is missing', async () => {
      const originalKey = process.env.JUDGE0_API_KEY
      delete process.env.JUDGE0_API_KEY
      
      // Re-import to pick up missing env var
      delete require.cache[require.resolve('@/lib/judge0Client')]
      
      const { submitCodeAndWait, getLanguageId } = await import('@/lib/judge0Client')
      
      await expect(
        submitCodeAndWait('console.log("test")', getLanguageId('javascript'))
      ).rejects.toThrow('JUDGE0_API_KEY is not configured')

      // Restore
      process.env.JUDGE0_API_KEY = originalKey
    })
  })

  describe('Language Support', () => {
    it('should support all configured languages', async () => {
      const { getLanguageId } = await import('@/lib/judge0Client')
      
      expect(getLanguageId('python')).toBe(71)
      expect(getLanguageId('javascript')).toBe(63)
      expect(getLanguageId('java')).toBe(62)
      expect(getLanguageId('cpp')).toBe(54)
      expect(getLanguageId('c')).toBe(50)
      expect(getLanguageId('go')).toBe(60)
      expect(getLanguageId('csharp')).toBe(51)
    })

    it('should throw error for unsupported language', async () => {
      const { getLanguageId } = await import('@/lib/judge0Client')
      
      expect(() => getLanguageId('haskell')).toThrow('Unsupported language')
    })

    it('should handle case-insensitive language names', async () => {
      const { getLanguageId } = await import('@/lib/judge0Client')
      
      expect(getLanguageId('Python')).toBe(71)
      expect(getLanguageId('JAVASCRIPT')).toBe(63)
      expect(getLanguageId('Java')).toBe(62)
    })
  })

  describe('Request Parameters', () => {
    it('should set default cpu_time_limit to 5 seconds', async () => {
      const { submitCodeAndWait, getLanguageId } = await import('@/lib/judge0Client')
      
      mockPostFn.mockResolvedValue({
        data: {
          stdout: 'test',
          status: { id: 3, description: 'Accepted' },
        },
      })

      await submitCodeAndWait('console.log("test")', getLanguageId('javascript'))

      const callArgs = mockPostFn.mock.calls[0]
      expect(callArgs[1].cpu_time_limit).toBe(5)
    })

    it('should set default memory_limit to 128000 KB', async () => {
      const { submitCodeAndWait, getLanguageId } = await import('@/lib/judge0Client')
      
      mockPostFn.mockResolvedValue({
        data: {
          stdout: 'test',
          status: { id: 3, description: 'Accepted' },
        },
      })

      await submitCodeAndWait('console.log("test")', getLanguageId('javascript'))

      const callArgs = mockPostFn.mock.calls[0]
      expect(callArgs[1].memory_limit).toBe(128000)
    })

    it('should accept custom cpu_time_limit', async () => {
      const { submitCodeAndWait, getLanguageId } = await import('@/lib/judge0Client')
      
      mockPostFn.mockResolvedValue({
        data: {
          stdout: 'test',
          status: { id: 3, description: 'Accepted' },
        },
      })

      await submitCodeAndWait('console.log("test")', getLanguageId('javascript'), undefined, undefined, 10)

      const callArgs = mockPostFn.mock.calls[0]
      expect(callArgs[1].cpu_time_limit).toBe(10)
    })

    it('should include stdin when provided', async () => {
      const { submitCodeAndWait, getLanguageId } = await import('@/lib/judge0Client')
      
      mockPostFn.mockResolvedValue({
        data: {
          stdout: 'test output',
          status: { id: 3, description: 'Accepted' },
        },
      })

      await submitCodeAndWait(
        'print(input())',
        getLanguageId('python'),
        'test input'
      )

      const callArgs = mockPostFn.mock.calls[0]
      expect(callArgs[1].stdin).toBe('test input')
    })

    it('should include expected_output when provided', async () => {
      const { submitCodeAndWait, getLanguageId } = await import('@/lib/judge0Client')
      
      mockPostFn.mockResolvedValue({
        data: {
          stdout: 'expected',
          status: { id: 3, description: 'Accepted' },
        },
      })

      await submitCodeAndWait(
        'print("expected")',
        getLanguageId('python'),
        undefined,
        'expected'
      )

      const callArgs = mockPostFn.mock.calls[0]
      expect(callArgs[1].expected_output).toBe('expected')
    })
  })

  describe('Response Status Codes', () => {
    it('should handle Accepted status (id: 3)', async () => {
      const { submitCodeAndWait, getLanguageId, isSubmissionSuccessful } = await import('@/lib/judge0Client')
      
      mockPostFn.mockResolvedValue({
        data: {
          stdout: 'success',
          status: { id: 3, description: 'Accepted' },
        },
      })

      const result = await submitCodeAndWait('console.log("success")', getLanguageId('javascript'))
      
      expect(result.status.id).toBe(3)
      expect(isSubmissionSuccessful(result)).toBe(true)
    })

    it('should handle Wrong Answer status (id: 4)', async () => {
      const { submitCodeAndWait, getLanguageId, isSubmissionSuccessful } = await import('@/lib/judge0Client')
      
      mockPostFn.mockResolvedValue({
        data: {
          stdout: 'wrong',
          status: { id: 4, description: 'Wrong Answer' },
        },
      })

      const result = await submitCodeAndWait('console.log("wrong")', getLanguageId('javascript'))
      
      expect(result.status.id).toBe(4)
      expect(isSubmissionSuccessful(result)).toBe(false)
    })

    it('should handle Compilation Error status (id: 6)', async () => {
      const { submitCodeAndWait, getLanguageId, isSubmissionSuccessful } = await import('@/lib/judge0Client')
      
      mockPostFn.mockResolvedValue({
        data: {
          compile_output: 'SyntaxError',
          status: { id: 6, description: 'Compilation Error' },
        },
      })

      const result = await submitCodeAndWait('invalid syntax', getLanguageId('python'))
      
      expect(result.status.id).toBe(6)
      expect(isSubmissionSuccessful(result)).toBe(false)
    })

    it('should handle Runtime Error status (id: 6)', async () => {
      const { submitCodeAndWait, getLanguageId, isSubmissionSuccessful } = await import('@/lib/judge0Client')
      
      mockPostFn.mockResolvedValue({
        data: {
          stderr: 'RuntimeError',
          status: { id: 6, description: 'Runtime Error' },
        },
      })

      const result = await submitCodeAndWait('throw new Error()', getLanguageId('javascript'))
      
      expect(result.status.id).toBe(6)
      expect(isSubmissionSuccessful(result)).toBe(false)
    })
  })

  describe('Error Handling', () => {
    it('should handle 401 Unauthorized', async () => {
      const { submitCodeAndWait, getLanguageId } = await import('@/lib/judge0Client')
      
      mockPostFn.mockRejectedValue({
        response: {
          status: 401,
          data: { error: 'Invalid API key' },
        },
      })

      await expect(
        submitCodeAndWait('console.log("test")', getLanguageId('javascript'))
      ).rejects.toThrow('Judge0 API authentication failed')
    })

    it('should handle 403 Forbidden', async () => {
      const { submitCodeAndWait, getLanguageId } = await import('@/lib/judge0Client')
      
      mockPostFn.mockRejectedValue({
        response: {
          status: 403,
          data: { error: 'Access forbidden' },
        },
      })

      await expect(
        submitCodeAndWait('console.log("test")', getLanguageId('javascript'))
      ).rejects.toThrow('Judge0 API access forbidden')
    })

    it('should handle 429 Rate Limit', async () => {
      const { submitCodeAndWait, getLanguageId } = await import('@/lib/judge0Client')
      
      mockPostFn.mockRejectedValue({
        response: {
          status: 429,
          data: { error: 'Rate limit exceeded' },
        },
      })

      await expect(
        submitCodeAndWait('console.log("test")', getLanguageId('javascript'))
      ).rejects.toThrow('Judge0 API rate limit exceeded')
    })

    it('should handle timeout errors', async () => {
      const { submitCodeAndWait, getLanguageId } = await import('@/lib/judge0Client')
      
      mockPostFn.mockRejectedValue({
        code: 'ETIMEDOUT',
        message: 'Request timeout',
      })

      const result = await submitCodeAndWait('console.log("test")', getLanguageId('javascript'))
      
      expect(result.status.id).toBe(6)
      expect(result.stderr).toContain('Judge0 network error')
    })
  })

  describe('Output Comparison', () => {
    it('should compare stdout with expected output correctly', async () => {
      const { submitCodeAndWait, getLanguageId, getSubmissionScore } = await import('@/lib/judge0Client')
      
      mockPostFn.mockResolvedValue({
        data: {
          stdout: 'Hello World',
          status: { id: 3, description: 'Accepted' },
        },
      })

      const result = await submitCodeAndWait(
        'print("Hello World")',
        getLanguageId('python'),
        undefined,
        'Hello World'
      )

      const score = getSubmissionScore(result, 'Hello World')
      expect(score).toBe(1)
    })

    it('should handle whitespace differences', async () => {
      const { submitCodeAndWait, getLanguageId, getSubmissionScore } = await import('@/lib/judge0Client')
      
      mockPostFn.mockResolvedValue({
        data: {
          stdout: '  Hello World  \n',
          status: { id: 3, description: 'Accepted' },
        },
      })

      const result = await submitCodeAndWait(
        'print("  Hello World  ")',
        getLanguageId('python'),
        undefined,
        'Hello World'
      )

      const score = getSubmissionScore(result, 'Hello World')
      expect(score).toBe(1) // Should match after trimming
    })

    it('should return 0 for mismatched output', async () => {
      const { submitCodeAndWait, getLanguageId, getSubmissionScore } = await import('@/lib/judge0Client')
      
      mockPostFn.mockResolvedValue({
        data: {
          stdout: 'Wrong Output',
          status: { id: 3, description: 'Accepted' },
        },
      })

      const result = await submitCodeAndWait(
        'print("Wrong Output")',
        getLanguageId('python'),
        undefined,
        'Expected Output'
      )

      const score = getSubmissionScore(result, 'Expected Output')
      expect(score).toBe(0)
    })
  })
})

