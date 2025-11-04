import { describe, it, expect, beforeEach, vi } from 'vitest'
import { gradeAIInterview } from '@/lib/gradingService'

// Mock OpenAI API
global.fetch = vi.fn()

describe('AI Interview Grading', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('grades interview with existing feedback', async () => {
    const question = {
      _id: 'test-id',
      maxScore: 10,
      aiInterviewConfig: {
        interviewType: 'technical' as const,
        durationMinutes: 5,
      },
    }

    const answer = JSON.stringify({
      transcript: 'Test transcript',
      feedback: {
        userFeedback: 'Great job!',
        detailedFeedback: 'Detailed analysis',
        evaluation: {
          communication: 8,
          technicalKnowledge: 7,
          problemSolving: 8,
          overallScore: 7,
        },
      },
    })

    const result = await gradeAIInterview(question, answer)

    expect(result.score).toBe(7) // 7/10 * 10 = 7
    expect(result.aiInterviewResult?.userFeedback).toBe('Great job!')
    expect(result.aiInterviewResult?.evaluation.overallScore).toBe(7)
  })

  it('generates feedback when not present', async () => {
    const question = {
      _id: 'test-id',
      maxScore: 10,
      aiInterviewConfig: {
        interviewType: 'technical' as const,
        durationMinutes: 5,
      },
    }

    const answer = JSON.stringify({
      transcript: 'Test transcript',
      duration: 300,
    })

    const mockFeedback = {
      userFeedback: 'Thank you!',
      detailedFeedback: 'Analysis',
      evaluation: {
        communication: 8,
        technicalKnowledge: 7,
        problemSolving: 8,
        overallScore: 7,
      },
    }

    // Mock generateInterviewFeedback
    vi.mock('@/lib/openaiRealtime', async () => {
      const actual = await vi.importActual('@/lib/openaiRealtime')
      return {
        ...actual,
        generateInterviewFeedback: vi.fn().mockResolvedValue(mockFeedback),
      }
    })

    const result = await gradeAIInterview(question, answer)

    expect(result.score).toBeGreaterThan(0)
    expect(result.aiInterviewResult).toBeDefined()
  })

  it('returns zero score for empty answer', async () => {
    const question = {
      _id: 'test-id',
      maxScore: 10,
      aiInterviewConfig: {
        interviewType: 'technical' as const,
        durationMinutes: 5,
      },
    }

    const result = await gradeAIInterview(question, '')

    expect(result.score).toBe(0)
    expect(result.aiInterviewResult?.userFeedback).toContain('not completed')
  })

  it('calculates score correctly based on overallScore', async () => {
    const question = {
      _id: 'test-id',
      maxScore: 20,
      aiInterviewConfig: {
        interviewType: 'behavioral' as const,
        durationMinutes: 5,
      },
    }

    const answer = JSON.stringify({
      transcript: 'Test',
      feedback: {
        evaluation: {
          overallScore: 8, // 8/10
        },
      },
    })

    const result = await gradeAIInterview(question, answer)

    // 8/10 * 20 = 16
    expect(result.score).toBe(16)
  })
})

