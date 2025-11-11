import { describe, it, expect, beforeEach, vi } from 'vitest'
import { gradeCodeQuestion } from '@/lib/grading/code'

// Mock dependencies
const mockPostFn = vi.hoisted(() => vi.fn())
const mockGradeResponse = vi.hoisted(() => vi.fn())

vi.mock('axios', () => {
  return {
    default: {
      create: vi.fn(() => ({
        post: mockPostFn,
      })),
    },
  }
})

vi.mock('@/lib/aiEvaluator', () => ({
  gradeResponse: () => mockGradeResponse(),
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

describe('Test Case Execution Tests', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockGradeResponse.mockResolvedValue({
      correctness: 'Correct',
      score: 10,
      feedback: 'Good solution',
    })
  })

  describe('Test Case Discovery', () => {
    it('should discover test cases from codeConfigs', async () => {
      const question = {
        _id: 'q1',
        type: 'code',
        language: 'python',
        maxScore: 10,
        codeConfigs: [
          {
            language: 'python',
            testCases: [
              { input: '5', expectedOutput: '25', isHidden: false },
              { input: '10', expectedOutput: '100', isHidden: false },
            ],
          },
        ],
      }

      mockPostFn
        .mockResolvedValueOnce({
          data: {
            stdout: '25',
            status: { id: 3, description: 'Accepted' },
            time: '0.001',
          },
        })
        .mockResolvedValueOnce({
          data: {
            stdout: '100',
            status: { id: 3, description: 'Accepted' },
            time: '0.001',
          },
        })

      const result = await gradeCodeQuestion(question, 'def square(n): return n * n')

      expect(result.judge0Result.totalTests).toBe(2)
      expect(result.judge0Result.passedTests).toBe(2)
      expect(result.score).toBe(10)
    })

    it('should filter test cases by language', async () => {
      const question = {
        _id: 'q1',
        type: 'code',
        language: 'javascript',
        maxScore: 10,
        codeConfigs: [
          {
            language: 'python',
            testCases: [
              { input: '5', expectedOutput: '25', isHidden: false },
            ],
          },
          {
            language: 'javascript',
            testCases: [
              { input: '5', expectedOutput: '25', isHidden: false },
              { input: '10', expectedOutput: '100', isHidden: false },
            ],
          },
        ],
      }

      mockPostFn
        .mockResolvedValueOnce({
          data: {
            stdout: '25',
            status: { id: 3, description: 'Accepted' },
            time: '0.001',
          },
        })
        .mockResolvedValueOnce({
          data: {
            stdout: '100',
            status: { id: 3, description: 'Accepted' },
            time: '0.001',
          },
        })

      const result = await gradeCodeQuestion(question, JSON.stringify({
        language: 'javascript',
        code: 'function square(n) { return n * n; }',
      }))

      expect(result.judge0Result.totalTests).toBe(2)
      expect(mockPostFn).toHaveBeenCalledTimes(2)
    })

    it('should use answerKey when no test cases exist', async () => {
      const question = {
        _id: 'q1',
        type: 'code',
        language: 'python',
        maxScore: 10,
        answerKey: 'Hello World',
        codeConfigs: [],
      }

      mockPostFn.mockResolvedValue({
        data: {
          stdout: 'Hello World',
          status: { id: 3, description: 'Accepted' },
          time: '0.001',
        },
      })

      const result = await gradeCodeQuestion(question, 'print("Hello World")')

      expect(result.judge0Result).toBeDefined()
      expect(result.score).toBe(10)
      expect(mockPostFn).toHaveBeenCalledTimes(1)
    })
  })

  describe('Test Case Execution', () => {
    it('should execute all test cases sequentially', async () => {
      const question = {
        _id: 'q1',
        type: 'code',
        language: 'python',
        maxScore: 10,
        codeConfigs: [
          {
            language: 'python',
            testCases: [
              { input: '1', expectedOutput: '1', isHidden: false },
              { input: '2', expectedOutput: '4', isHidden: false },
              { input: '3', expectedOutput: '9', isHidden: false },
            ],
          },
        ],
      }

      mockPostFn
        .mockResolvedValueOnce({
          data: { stdout: '1', status: { id: 3, description: 'Accepted' }, time: '0.001' },
        })
        .mockResolvedValueOnce({
          data: { stdout: '4', status: { id: 3, description: 'Accepted' }, time: '0.001' },
        })
        .mockResolvedValueOnce({
          data: { stdout: '9', status: { id: 3, description: 'Accepted' }, time: '0.001' },
        })

      const result = await gradeCodeQuestion(question, 'def square(n): return n * n')

      expect(mockPostFn).toHaveBeenCalledTimes(3)
      expect(result.judge0Result.passedTests).toBe(3)
      expect(result.judge0Result.totalTests).toBe(3)
    })

    it('should handle test case failures', async () => {
      const question = {
        _id: 'q1',
        type: 'code',
        language: 'python',
        maxScore: 10,
        codeConfigs: [
          {
            language: 'python',
            testCases: [
              { input: '1', expectedOutput: '1', isHidden: false },
              { input: '2', expectedOutput: '4', isHidden: false },
              { input: '3', expectedOutput: '9', isHidden: false },
            ],
          },
        ],
      }

      mockPostFn
        .mockResolvedValueOnce({
          data: { stdout: '1', status: { id: 3, description: 'Accepted' }, time: '0.001' },
        })
        .mockResolvedValueOnce({
          data: { stdout: '5', status: { id: 3, description: 'Accepted' }, time: '0.001' }, // Wrong
        })
        .mockResolvedValueOnce({
          data: { stdout: '9', status: { id: 3, description: 'Accepted' }, time: '0.001' },
        })

      const result = await gradeCodeQuestion(question, 'def square(n): return n * n if n != 2 else 5')

      expect(result.judge0Result.passedTests).toBe(2)
      expect(result.judge0Result.totalTests).toBe(3)
      expect(result.score).toBe(Math.round((2 / 3) * 10))
    })

    it('should handle runtime errors in test cases', async () => {
      const question = {
        _id: 'q1',
        type: 'code',
        language: 'python',
        maxScore: 10,
        codeConfigs: [
          {
            language: 'python',
            testCases: [
              { input: '1', expectedOutput: '1', isHidden: false },
              { input: '0', expectedOutput: '0', isHidden: false },
            ],
          },
        ],
      }

      mockPostFn
        .mockResolvedValueOnce({
          data: { stdout: '1', status: { id: 3, description: 'Accepted' }, time: '0.001' },
        })
        .mockResolvedValueOnce({
          data: {
            stdout: null,
            stderr: 'ZeroDivisionError',
            status: { id: 6, description: 'Runtime Error' },
            time: '0.001',
          },
        })

      const result = await gradeCodeQuestion(question, 'def divide(n): return 10 / n')

      expect(result.judge0Result.passedTests).toBe(1)
      expect(result.judge0Result.totalTests).toBe(2)
    })

    it('should handle compilation errors', async () => {
      const question = {
        _id: 'q1',
        type: 'code',
        language: 'python',
        maxScore: 10,
        codeConfigs: [
          {
            language: 'python',
            testCases: [
              { input: '1', expectedOutput: '1', isHidden: false },
            ],
          },
        ],
      }

      mockPostFn.mockResolvedValue({
        data: {
          stdout: null,
          compile_output: 'SyntaxError: invalid syntax',
          status: { id: 6, description: 'Compilation Error' },
          time: '0.000',
        },
      })

      const result = await gradeCodeQuestion(question, 'def invalid syntax')

      expect(result.judge0Result.passedTests).toBe(0)
      expect(result.judge0Result.totalTests).toBe(1)
      expect(result.score).toBe(0)
    })
  })

  describe('Scoring Mechanism', () => {
    it('should calculate score based on passed tests', async () => {
      const question = {
        _id: 'q1',
        type: 'code',
        language: 'python',
        maxScore: 20,
        codeConfigs: [
          {
            language: 'python',
            testCases: [
              { input: '1', expectedOutput: '1', isHidden: false },
              { input: '2', expectedOutput: '4', isHidden: false },
              { input: '3', expectedOutput: '9', isHidden: false },
              { input: '4', expectedOutput: '16', isHidden: false },
            ],
          },
        ],
      }

      mockPostFn
        .mockResolvedValueOnce({
          data: { stdout: '1', status: { id: 3, description: 'Accepted' }, time: '0.001' },
        })
        .mockResolvedValueOnce({
          data: { stdout: '4', status: { id: 3, description: 'Accepted' }, time: '0.001' },
        })
        .mockResolvedValueOnce({
          data: { stdout: '9', status: { id: 3, description: 'Accepted' }, time: '0.001' },
        })
        .mockResolvedValueOnce({
          data: { stdout: '15', status: { id: 3, description: 'Accepted' }, time: '0.001' }, // Wrong
        })

      const result = await gradeCodeQuestion(question, 'def square(n): return n * n if n < 4 else 15')

      expect(result.judge0Result.passedTests).toBe(3)
      expect(result.judge0Result.totalTests).toBe(4)
      expect(result.score).toBe(Math.round((3 / 4) * 20)) // 15
    })

    it('should return 0 score for empty answer', async () => {
      const question = {
        _id: 'q1',
        type: 'code',
        language: 'python',
        maxScore: 10,
        codeConfigs: [
          {
            language: 'python',
            testCases: [
              { input: '1', expectedOutput: '1', isHidden: false },
            ],
          },
        ],
      }

      const result = await gradeCodeQuestion(question, '')

      expect(result.score).toBe(0)
      expect(result.judge0Result).toBeNull()
      expect(mockPostFn).not.toHaveBeenCalled()
    })

    it('should handle all tests passing', async () => {
      const question = {
        _id: 'q1',
        type: 'code',
        language: 'python',
        maxScore: 10,
        codeConfigs: [
          {
            language: 'python',
            testCases: [
              { input: '1', expectedOutput: '1', isHidden: false },
              { input: '2', expectedOutput: '4', isHidden: false },
            ],
          },
        ],
      }

      mockPostFn
        .mockResolvedValueOnce({
          data: { stdout: '1', status: { id: 3, description: 'Accepted' }, time: '0.001' },
        })
        .mockResolvedValueOnce({
          data: { stdout: '4', status: { id: 3, description: 'Accepted' }, time: '0.001' },
        })

      const result = await gradeCodeQuestion(question, 'def square(n): return n * n')

      expect(result.judge0Result.status.id).toBe(3)
      expect(result.judge0Result.status.description).toBe('Accepted')
      expect(result.score).toBe(10)
    })

    it('should handle partial test passing', async () => {
      const question = {
        _id: 'q1',
        type: 'code',
        language: 'python',
        maxScore: 10,
        codeConfigs: [
          {
            language: 'python',
            testCases: [
              { input: '1', expectedOutput: '1', isHidden: false },
              { input: '2', expectedOutput: '4', isHidden: false },
            ],
          },
        ],
      }

      mockPostFn
        .mockResolvedValueOnce({
          data: { stdout: '1', status: { id: 3, description: 'Accepted' }, time: '0.001' },
        })
        .mockResolvedValueOnce({
          data: { stdout: '5', status: { id: 3, description: 'Accepted' }, time: '0.001' }, // Wrong
        })

      const result = await gradeCodeQuestion(question, 'def square(n): return n * n if n == 1 else 5')

      expect(result.judge0Result.status.id).toBe(4)
      expect(result.judge0Result.status.description).toContain('Partial')
      expect(result.score).toBe(5)
    })
  })

  describe('Hidden vs Visible Test Cases', () => {
    it('should execute both hidden and visible test cases during grading', async () => {
      const question = {
        _id: 'q1',
        type: 'code',
        language: 'python',
        maxScore: 10,
        codeConfigs: [
          {
            language: 'python',
            testCases: [
              { input: '1', expectedOutput: '1', isHidden: false },
              { input: '2', expectedOutput: '4', isHidden: true }, // Hidden
              { input: '3', expectedOutput: '9', isHidden: false },
            ],
          },
        ],
      }

      mockPostFn
        .mockResolvedValueOnce({
          data: { stdout: '1', status: { id: 3, description: 'Accepted' }, time: '0.001' },
        })
        .mockResolvedValueOnce({
          data: { stdout: '4', status: { id: 3, description: 'Accepted' }, time: '0.001' },
        })
        .mockResolvedValueOnce({
          data: { stdout: '9', status: { id: 3, description: 'Accepted' }, time: '0.001' },
        })

      const result = await gradeCodeQuestion(question, 'def square(n): return n * n')

      // All test cases should be executed during grading (both hidden and visible)
      expect(mockPostFn).toHaveBeenCalledTimes(3)
      expect(result.judge0Result.totalTests).toBe(3)
      expect(result.judge0Result.passedTests).toBe(3)
    })
  })

  describe('Error Handling', () => {
    it('should handle Judge0 API errors gracefully', async () => {
      const question = {
        _id: 'q1',
        type: 'code',
        language: 'python',
        maxScore: 10,
        codeConfigs: [
          {
            language: 'python',
            testCases: [
              { input: '1', expectedOutput: '1', isHidden: false },
            ],
          },
        ],
      }

      mockPostFn.mockRejectedValue(new Error('Judge0 API error'))

      const result = await gradeCodeQuestion(question, 'def square(n): return n * n')

      expect(result.judge0Result.passedTests).toBe(0)
      expect(result.judge0Result.totalTests).toBe(1)
      expect(result.score).toBe(0)
    })

    it('should continue executing remaining test cases after one fails', async () => {
      const question = {
        _id: 'q1',
        type: 'code',
        language: 'python',
        maxScore: 10,
        codeConfigs: [
          {
            language: 'python',
            testCases: [
              { input: '1', expectedOutput: '1', isHidden: false },
              { input: '2', expectedOutput: '4', isHidden: false },
              { input: '3', expectedOutput: '9', isHidden: false },
            ],
          },
        ],
      }

      mockPostFn
        .mockResolvedValueOnce({
          data: { stdout: '1', status: { id: 3, description: 'Accepted' }, time: '0.001' },
        })
        .mockRejectedValueOnce(new Error('Network error'))
        .mockResolvedValueOnce({
          data: { stdout: '9', status: { id: 3, description: 'Accepted' }, time: '0.001' },
        })

      const result = await gradeCodeQuestion(question, 'def square(n): return n * n')

      expect(mockPostFn).toHaveBeenCalledTimes(3)
      expect(result.judge0Result.passedTests).toBe(2)
      expect(result.judge0Result.totalTests).toBe(3)
    })
  })

  describe('AI Feedback Integration', () => {
    it('should generate AI feedback after test execution', async () => {
      const question = {
        _id: 'q1',
        type: 'code',
        language: 'python',
        maxScore: 10,
        answerKey: 'def square(n): return n * n',
        codeConfigs: [],
      }

      mockPostFn.mockResolvedValue({
        data: {
          stdout: '25',
          status: { id: 3, description: 'Accepted' },
          time: '0.001',
        },
      })

      mockGradeResponse.mockResolvedValue({
        correctness: 'Correct',
        score: 10,
        feedback: 'Good solution',
      })

      const result = await gradeCodeQuestion(question, 'def square(n): return n * n')

      expect(result.aiFeedback).toBeDefined()
      expect(mockGradeResponse).toHaveBeenCalled()
    })

    it('should handle AI feedback generation errors gracefully', async () => {
      const question = {
        _id: 'q1',
        type: 'code',
        language: 'python',
        maxScore: 10,
        answerKey: 'def square(n): return n * n',
        codeConfigs: [],
      }

      mockPostFn.mockResolvedValue({
        data: {
          stdout: '25',
          status: { id: 3, description: 'Accepted' },
          time: '0.001',
        },
      })

      mockGradeResponse.mockRejectedValue(new Error('AI service error'))

      const result = await gradeCodeQuestion(question, 'def square(n): return n * n')

      // Should still return result even if AI feedback fails
      expect(result.score).toBeDefined()
      expect(result.judge0Result).toBeDefined()
    })
  })
})

