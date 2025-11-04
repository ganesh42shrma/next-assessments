import { describe, it, expect, beforeEach, vi } from 'vitest'
import { generateInterviewSystemPrompt, generateInterviewFeedback } from '@/lib/openaiRealtime'

// Mock OpenAI API
global.fetch = vi.fn()

describe('OpenAI Realtime API Integration', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('generateInterviewSystemPrompt', () => {
    // Note: These tests may need async/await handling if prompts are loaded from DB
    it('generates technical interview prompt', async () => {
      const prompt = await generateInterviewSystemPrompt('technical', undefined, 'Test context')
      expect(prompt).toContain('technical interviewer')
      expect(prompt).toContain('Test context')
    })

    it('generates behavioral interview prompt', async () => {
      const prompt = await generateInterviewSystemPrompt('behavioral')
      expect(prompt).toContain('behavioral interviewer')
      expect(prompt).toContain('STAR method')
    })

    it('generates mixed interview prompt', async () => {
      const prompt = await generateInterviewSystemPrompt('mixed')
      expect(prompt).toContain('mixed interview')
    })

    it('generates custom interview prompt', async () => {
      const customPrompt = 'Custom interview instructions'
      const prompt = await generateInterviewSystemPrompt('custom', customPrompt)
      expect(prompt).toBe(customPrompt)
    })
  })

  describe('generateInterviewFeedback', () => {
    it('generates feedback from transcript', async () => {
      const mockFeedback = {
        userFeedback: 'Great interview!',
        detailedFeedback: 'Detailed analysis here',
        evaluation: {
          communication: 8,
          technicalKnowledge: 7,
          problemSolving: 8,
          overallScore: 7,
        },
      }

      ;(global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          choices: [{
            message: {
              content: JSON.stringify(mockFeedback),
            },
          }],
        }),
      })

      const result = await generateInterviewFeedback(
        'User: Hello\nInterviewer: Tell me about yourself',
        'technical',
        300
      )

      expect(result.userFeedback).toBe(mockFeedback.userFeedback)
      expect(result.detailedFeedback).toBe(mockFeedback.detailedFeedback)
      expect(result.evaluation.overallScore).toBe(7)
    })

    it('handles API errors gracefully', async () => {
      ;(global.fetch as any).mockResolvedValueOnce({
        ok: false,
        status: 500,
        json: async () => ({ error: { message: 'API Error' } }),
      })

      await expect(
        generateInterviewFeedback('test transcript', 'technical', 300)
      ).rejects.toThrow()
    })
  })
})

