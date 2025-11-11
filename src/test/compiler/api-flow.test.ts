import { describe, it, expect, beforeEach, vi } from 'vitest'
import { NextRequest } from 'next/server'

// Set environment variables
process.env.JUDGE0_API_KEY = 'test-api-key'
process.env.JUDGE0_API_BASE_URL = 'https://api.judge0.com'

// Mock dependencies
const mockPostFn = vi.hoisted(() => vi.fn())
const mockGetServerAuthToken = vi.hoisted(() => vi.fn())

vi.mock('axios', () => {
  return {
    default: {
      create: vi.fn(() => ({
        post: mockPostFn,
      })),
    },
  }
})

vi.mock('@/lib/authToken', () => ({
  getServerAuthToken: () => mockGetServerAuthToken(),
}))

vi.mock('@/lib/apiLogger', () => ({
  withApiLogger: (handler: any) => handler,
  apiLogger: {
    info: vi.fn(),
    error: vi.fn(),
    debug: vi.fn(),
  },
}))

describe('API Flow Tests - CodeQuestion → /api/judge0/run → Judge0', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockGetServerAuthToken.mockResolvedValue({
      sub: 'test-user-id',
      email: 'test@example.com',
    })
  })

  describe('POST /api/judge0/run - Request Flow', () => {
    it('should accept valid code submission request', async () => {
      const { POST } = await import('@/app/api/judge0/run/route')
      
      mockPostFn.mockResolvedValue({
        data: {
          stdout: '[0,1]',
          stderr: null,
          compile_output: null,
          time: '0.001',
          memory: '1234',
          status: {
            id: 3,
            description: 'Accepted',
          },
        },
      })

      const request = new NextRequest('http://localhost/api/judge0/run', {
        method: 'POST',
        body: JSON.stringify({
          sourceCode: 'function twoSum(nums, target) { return [0, 1]; }',
          language: 'javascript',
          stdin: '[2,7,11,15], 9',
          expectedOutput: '[0,1]',
        }),
      })

      const response = await POST(request)
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data).toHaveProperty('status')
      expect(data.status.id).toBe(3)
      expect(data.stdout).toBe('[0,1]')
    })

    it('should require authentication', async () => {
      const { POST } = await import('@/app/api/judge0/run/route')
      
      mockGetServerAuthToken.mockResolvedValue(null)

      const request = new NextRequest('http://localhost/api/judge0/run', {
        method: 'POST',
        body: JSON.stringify({
          sourceCode: 'console.log("test")',
          language: 'javascript',
        }),
      })

      const response = await POST(request)
      const data = await response.json()

      expect(response.status).toBe(401)
      expect(data.error).toContain('Authentication required')
    })

    it('should require sourceCode and language', async () => {
      const { POST } = await import('@/app/api/judge0/run/route')

      const request = new NextRequest('http://localhost/api/judge0/run', {
        method: 'POST',
        body: JSON.stringify({
          // Missing sourceCode and language
        }),
      })

      const response = await POST(request)
      const data = await response.json()

      expect(response.status).toBe(400)
      expect(data.error).toContain('Source code and language are required')
    })

    it('should pass through code and stdin unchanged (harness disabled)', async () => {
      const { POST } = await import('@/app/api/judge0/run/route')
      
      mockPostFn.mockResolvedValue({
        data: {
          stdout: '[0,1]',
          status: { id: 3, description: 'Accepted' },
        },
      })

      const rawSource = `
            class Solution {
              twoSum(nums, target) {
                return [0, 1];
              }
            }
          `
      const rawStdin = '[2,7,11,15], 9'
      const request = new NextRequest('http://localhost/api/judge0/run', {
        method: 'POST',
        body: JSON.stringify({
          sourceCode: rawSource,
          language: 'javascript',
          stdin: rawStdin,
        }),
      })

      await POST(request)

      // Verify Judge0 was called without harness wrapping
      expect(mockPostFn).toHaveBeenCalled()
      const callArgs = mockPostFn.mock.calls[0]
      const requestBody = callArgs[1]
      
      expect(requestBody.source_code).toBe(rawSource)
      expect(requestBody.stdin).toBe(rawStdin)
    })
  })

  describe('Judge0 API Integration', () => {
    it('should send correct request format to Judge0', async () => {
      const { submitCodeAndWait, getLanguageId } = await import('@/lib/judge0Client')
      
      mockPostFn.mockResolvedValue({
        data: {
          stdout: 'Hello World',
          status: { id: 3, description: 'Accepted' },
          time: '0.001',
        },
      })

      await submitCodeAndWait(
        'console.log("Hello World")',
        getLanguageId('javascript'),
        undefined,
        'Hello World'
      )

      expect(mockPostFn).toHaveBeenCalledWith(
        '/submissions',
        expect.objectContaining({
          source_code: 'console.log("Hello World")',
          language_id: 63, // JavaScript
          cpu_time_limit: 5,
          memory_limit: 128000,
        }),
        expect.objectContaining({
          params: {
            base64_encoded: 'false',
            wait: 'true',
          },
        })
      )
    })

    it('should handle Judge0 API errors gracefully', async () => {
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

    it('should handle network errors gracefully', async () => {
      const { submitCodeAndWait, getLanguageId } = await import('@/lib/judge0Client')
      
      mockPostFn.mockRejectedValue({
        code: 'ENOTFOUND',
        message: 'getaddrinfo ENOTFOUND api.judge0.com',
      })

      const result = await submitCodeAndWait('console.log("test")', getLanguageId('javascript'))
      
      // Should return error result instead of throwing
      expect(result.status.id).toBe(6)
      expect(result.status.description).toBe('Runtime Error')
      expect(result.stderr).toContain('Judge0 network error')
    })

    it('should handle rate limit errors', async () => {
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
  })

  describe('Response Format Validation', () => {
    it('should map Judge0 response correctly', async () => {
      const { submitCodeAndWait, getLanguageId } = await import('@/lib/judge0Client')
      
      mockPostFn.mockResolvedValue({
        data: {
          stdout: 'Hello\nWorld',
          stderr: null,
          compile_output: null,
          time: '0.123',
          memory: '5678',
          status: {
            id: 3,
            description: 'Accepted',
          },
        },
      })

      const result = await submitCodeAndWait(
        'print("Hello\\nWorld")',
        getLanguageId('python')
      )

      expect(result).toEqual({
        status: {
          id: 3,
          description: 'Accepted',
        },
        stdout: 'Hello\nWorld',
        stderr: null,
        compile_output: null,
        time: '0.123',
        memory: '5678',
      })
    })

    it('should handle compile errors', async () => {
      const { submitCodeAndWait, getLanguageId } = await import('@/lib/judge0Client')
      
      mockPostFn.mockResolvedValue({
        data: {
          stdout: null,
          stderr: null,
          compile_output: 'SyntaxError: invalid syntax',
          time: '0.000',
          memory: '0',
          status: {
            id: 6,
            description: 'Compilation Error',
          },
        },
      })

      const result = await submitCodeAndWait(
        'def invalid python syntax',
        getLanguageId('python')
      )

      expect(result.status.id).toBe(6)
      expect(result.compile_output).toBe('SyntaxError: invalid syntax')
    })

    it('should handle runtime errors', async () => {
      const { submitCodeAndWait, getLanguageId } = await import('@/lib/judge0Client')
      
      mockPostFn.mockResolvedValue({
        data: {
          stdout: null,
          stderr: 'ReferenceError: x is not defined',
          compile_output: null,
          time: '0.001',
          memory: '1234',
          status: {
            id: 6,
            description: 'Runtime Error',
          },
        },
      })

      const result = await submitCodeAndWait(
        'console.log(x)',
        getLanguageId('javascript')
      )

      expect(result.status.id).toBe(6)
      expect(result.stderr).toBe('ReferenceError: x is not defined')
    })
  })

  describe('Bug Validation - B1: Async Token Response', () => {
    it('should fail when Judge0 returns token instead of result (BUG B1)', async () => {
      const { submitCodeAndWait, getLanguageId } = await import('@/lib/judge0Client')
      
      // Simulate async response (token-based)
      mockPostFn.mockResolvedValue({
        data: {
          token: 'abc123',
          // No direct result
        },
      })

      await expect(
        submitCodeAndWait('console.log("test")', getLanguageId('javascript'))
      ).rejects.toThrow('Asynchronous submission received but polling not implemented')
    })
  })

  describe('Bug Validation - B3: Network Error Handling', () => {
    it('should return error result for network failures (not throw)', async () => {
      const { submitCodeAndWait, getLanguageId } = await import('@/lib/judge0Client')
      
      mockPostFn.mockRejectedValue({
        code: 'ECONNREFUSED',
        message: 'Connection refused',
      })

      const result = await submitCodeAndWait('console.log("test")', getLanguageId('javascript'))
      
      // Should return error result, not throw
      expect(result.status.id).toBe(6)
      expect(result.stderr).toContain('Judge0 network error')
    })
  })
})

