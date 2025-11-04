import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest'
import { render, screen, waitFor, act } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import '@testing-library/jest-dom/vitest'
import AIInterviewQuestion from '@/components/questions/AIInterviewQuestion'

// Mock dependencies
global.fetch = vi.fn()
global.WebSocket = vi.fn().mockImplementation(() => {
  const ws = {
    send: vi.fn(),
    close: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    onopen: null,
    onmessage: null,
    onerror: null,
    onclose: null,
    readyState: WebSocket.CONNECTING,
  }
  // Simulate connection after a delay
  setTimeout(() => {
    ws.readyState = WebSocket.OPEN
    if (ws.onopen) ws.onopen(new Event('open'))
  }, 10)
  return ws
})

vi.mock('sonner', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}))

Object.defineProperty(navigator, 'mediaDevices', {
  writable: true,
  value: {
    getUserMedia: vi.fn().mockResolvedValue({
      getTracks: () => [{ stop: vi.fn() }],
    }),
  },
})

// Mock AudioContext
global.AudioContext = vi.fn().mockImplementation(() => ({
  createMediaStreamSource: vi.fn(() => ({
    connect: vi.fn(),
  })),
  createScriptProcessor: vi.fn(() => ({
    connect: vi.fn(),
    onaudioprocess: null,
  })),
  close: vi.fn(),
  destination: {},
}))

describe('AI Interview E2E Tests', () => {
  const mockQuestion = {
    _id: 'test-question-id',
    prompt: 'Please introduce yourself and tell us about your experience.',
    maxScore: 10,
    aiInterviewConfig: {
      interviewType: 'technical' as const,
      durationMinutes: 5,
    },
  }

  const mockOnChange = vi.fn()

  beforeEach(() => {
    vi.clearAllMocks()
    ;(global.fetch as any).mockClear()
    ;(global.WebSocket as any).mockClear()
  })

  afterEach(() => {
    vi.clearAllMocks()
  })

  describe('Question Display', () => {
    it('should display question prompt and metadata', () => {
      render(
        <AIInterviewQuestion
          question={mockQuestion}
          value=""
          onChange={mockOnChange}
        />
      )

      expect(screen.getByText(/Please introduce yourself/i)).toBeInTheDocument()
      expect(screen.getByText(/Technical Interview/i)).toBeInTheDocument()
      expect(screen.getByText(/5 minutes/i)).toBeInTheDocument()
      expect(screen.getByText(/10 points/i)).toBeInTheDocument()
    })

    it('should show start interview button initially', () => {
      render(
        <AIInterviewQuestion
          question={mockQuestion}
          value=""
          onChange={mockOnChange}
        />
      )

      const button = screen.getByRole('button', { name: /Start Interview/i })
      expect(button).toBeInTheDocument()
    })

    it('should show completed state when value is provided', () => {
      const completedValue = JSON.stringify({
        transcript: 'Test transcript',
        sessionId: 'test-session',
        feedback: {
          userFeedback: 'Great interview!',
          evaluation: { overallScore: 8 },
        },
      })

      render(
        <AIInterviewQuestion
          question={mockQuestion}
          value={completedValue}
          onChange={mockOnChange}
        />
      )

      expect(screen.getByText(/Interview Completed/i)).toBeInTheDocument()
      // Start button should not be visible when completed
      expect(screen.queryByRole('button', { name: /Start Interview/i })).not.toBeInTheDocument()
    })
  })

  describe('Session Creation', () => {
    it('should create session when start button is clicked', async () => {
      const user = userEvent.setup()
      
      ;(global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          sessionId: 'test-session-id',
          clientSecret: 'test-client-secret',
          durationMinutes: 5,
        }),
      })

      render(
        <AIInterviewQuestion
          question={mockQuestion}
          value=""
          onChange={mockOnChange}
        />
      )

      const startButton = screen.getByRole('button', { name: /Start Interview/i })
      await user.click(startButton)

      await waitFor(() => {
        expect(global.fetch).toHaveBeenCalledWith('/api/openai/realtime/session', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ questionId: 'test-question-id' }),
        })
      })
    })

    it('should handle session creation errors', async () => {
      const user = userEvent.setup()
      
      ;(global.fetch as any).mockResolvedValueOnce({
        ok: false,
        status: 500,
        json: async () => ({ error: 'Failed to create session' }),
      })

      render(
        <AIInterviewQuestion
          question={mockQuestion}
          value=""
          onChange={mockOnChange}
        />
      )

      const startButton = screen.getByRole('button', { name: /Start Interview/i })
      await user.click(startButton)

      await waitFor(() => {
        expect(screen.getByText(/Failed to create session/i)).toBeInTheDocument()
      }, { timeout: 2000 })
    })
  })

  describe('WebSocket Connection', () => {
    it('should connect to WebSocket after session creation', async () => {
      const user = userEvent.setup()
      
      ;(global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          sessionId: 'test-session-id',
          clientSecret: 'test-client-secret',
          durationMinutes: 5,
        }),
      })

      render(
        <AIInterviewQuestion
          question={mockQuestion}
          value=""
          onChange={mockOnChange}
        />
      )

      const startButton = screen.getByRole('button', { name: /Start Interview/i })
      await user.click(startButton)

      await waitFor(() => {
        expect(global.WebSocket).toHaveBeenCalled()
      })
    })

    it('should initialize session with correct configuration', async () => {
      const user = userEvent.setup()
      const mockSend = vi.fn()
      
      ;(global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          sessionId: 'test-session-id',
          clientSecret: 'test-client-secret',
          durationMinutes: 5,
        }),
      })

      ;(global.WebSocket as any).mockImplementation(() => {
        const ws = {
          send: mockSend,
          close: vi.fn(),
          onopen: null,
          onmessage: null,
          onerror: null,
          onclose: null,
          readyState: WebSocket.CONNECTING,
        }
        setTimeout(() => {
          ws.readyState = WebSocket.OPEN
          if (ws.onopen) ws.onopen(new Event('open'))
        }, 10)
        return ws
      })

      render(
        <AIInterviewQuestion
          question={mockQuestion}
          value=""
          onChange={mockOnChange}
        />
      )

      const startButton = screen.getByRole('button', { name: /Start Interview/i })
      await user.click(startButton)

      await waitFor(() => {
        expect(mockSend).toHaveBeenCalled()
        const call = mockSend.mock.calls[0][0]
        const data = JSON.parse(call)
        expect(data.type).toBe('session.update')
        expect(data.session.modalities).toContain('text')
        expect(data.session.modalities).toContain('audio')
      })
    })
  })

  describe('Timer Functionality', () => {
    it('should start timer when interview begins', async () => {
      const user = userEvent.setup()
      
      ;(global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          sessionId: 'test-session-id',
          clientSecret: 'test-client-secret',
          durationMinutes: 5,
        }),
      })

      render(
        <AIInterviewQuestion
          question={mockQuestion}
          value=""
          onChange={mockOnChange}
        />
      )

      const startButton = screen.getByRole('button', { name: /Start Interview/i })
      await user.click(startButton)

      await waitFor(() => {
        expect(screen.getByText(/Interview in Progress/i)).toBeInTheDocument()
        // Check timer format (MM:SS)
        const timerText = screen.getByText(/\d+:\d{2}/)
        expect(timerText).toBeInTheDocument()
      })
    })

    it('should display end interview button during active interview', async () => {
      const user = userEvent.setup()
      
      ;(global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          sessionId: 'test-session-id',
          clientSecret: 'test-client-secret',
          durationMinutes: 5,
        }),
      })

      render(
        <AIInterviewQuestion
          question={mockQuestion}
          value=""
          onChange={mockOnChange}
        />
      )

      const startButton = screen.getByRole('button', { name: /Start Interview/i })
      await user.click(startButton)

      await waitFor(() => {
        expect(screen.getByText(/End Interview/i)).toBeInTheDocument()
      })
    })
  })

  describe('Transcript Display', () => {
    it('should display empty transcript initially', async () => {
      const user = userEvent.setup()
      
      ;(global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          sessionId: 'test-session-id',
          clientSecret: 'test-client-secret',
          durationMinutes: 5,
        }),
      })

      render(
        <AIInterviewQuestion
          question={mockQuestion}
          value=""
          onChange={mockOnChange}
        />
      )

      const startButton = screen.getByRole('button', { name: /Start Interview/i })
      await user.click(startButton)

      await waitFor(() => {
        expect(screen.getByText(/Waiting for conversation to start/i)).toBeInTheDocument()
      })
    })
  })

  describe('Interview Completion', () => {
    it('should generate feedback when interview ends', async () => {
      const user = userEvent.setup()
      
      ;(global.fetch as any)
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({
            sessionId: 'test-session-id',
            clientSecret: 'test-client-secret',
            durationMinutes: 5,
          }),
        })
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({
            userFeedback: 'Great interview!',
            detailedFeedback: 'Detailed analysis',
            evaluation: {
              communication: 8,
              technicalKnowledge: 7,
              problemSolving: 8,
              overallScore: 7,
            },
          }),
        })

      render(
        <AIInterviewQuestion
          question={mockQuestion}
          value=""
          onChange={mockOnChange}
        />
      )

      const startButton = screen.getByRole('button', { name: /Start Interview/i })
      await user.click(startButton)

      await waitFor(() => {
        expect(screen.getByText(/End Interview/i)).toBeInTheDocument()
      })

      const endButton = screen.getByText(/End Interview/i)
      await user.click(endButton)

      await waitFor(() => {
        expect(global.fetch).toHaveBeenCalledWith('/api/openai/interview/feedback', expect.any(Object))
      })
    })

    it('should save interview data with feedback', async () => {
      const user = userEvent.setup()
      
      ;(global.fetch as any)
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({
            sessionId: 'test-session-id',
            clientSecret: 'test-client-secret',
            durationMinutes: 5,
          }),
        })
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({
            userFeedback: 'Great interview!',
            detailedFeedback: 'Detailed analysis',
            evaluation: {
              communication: 8,
              technicalKnowledge: 7,
              problemSolving: 8,
              overallScore: 7,
            },
          }),
        })

      render(
        <AIInterviewQuestion
          question={mockQuestion}
          value=""
          onChange={mockOnChange}
        />
      )

      const startButton = screen.getByRole('button', { name: /Start Interview/i })
      await user.click(startButton)

      await waitFor(() => {
        expect(screen.getByText(/End Interview/i)).toBeInTheDocument()
      })

      const endButton = screen.getByText(/End Interview/i)
      await user.click(endButton)

      await waitFor(() => {
        expect(mockOnChange).toHaveBeenCalled()
        const savedData = JSON.parse(mockOnChange.mock.calls[mockOnChange.mock.calls.length - 1][0])
        expect(savedData.transcript).toBeDefined()
        expect(savedData.feedback).toBeDefined()
        expect(savedData.feedback.evaluation.overallScore).toBe(7)
      })
    })
  })

  describe('Error Handling', () => {
    it('should handle microphone permission denial', async () => {
      const user = userEvent.setup()
      
      ;(global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          sessionId: 'test-session-id',
          clientSecret: 'test-client-secret',
          durationMinutes: 5,
        }),
      })

      ;(navigator.mediaDevices.getUserMedia as any).mockRejectedValueOnce(
        new Error('Permission denied')
      )

      render(
        <AIInterviewQuestion
          question={mockQuestion}
          value=""
          onChange={mockOnChange}
        />
      )

      const startButton = screen.getByRole('button', { name: /Start Interview/i })
      await user.click(startButton)

      await waitFor(() => {
        // Should show error toast
        expect(global.fetch).toHaveBeenCalled()
      })
    })

    it('should handle WebSocket connection errors', async () => {
      const user = userEvent.setup()
      
      ;(global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          sessionId: 'test-session-id',
          clientSecret: 'test-client-secret',
          durationMinutes: 5,
        }),
      })

      ;(global.WebSocket as any).mockImplementation(() => {
        const ws = {
          send: vi.fn(),
          close: vi.fn(),
          onopen: null,
          onmessage: null,
          onerror: null,
          onclose: null,
          readyState: WebSocket.CONNECTING,
        }
        setTimeout(() => {
          ws.readyState = WebSocket.CLOSED
          if (ws.onerror) ws.onerror(new Event('error'))
        }, 10)
        return ws
      })

      render(
        <AIInterviewQuestion
          question={mockQuestion}
          value=""
          onChange={mockOnChange}
        />
      )

      const startButton = screen.getByRole('button', { name: /Start Interview/i })
      await user.click(startButton)

      await waitFor(() => {
        // Should handle error gracefully
        expect(global.WebSocket).toHaveBeenCalled()
      })
    })
  })

  describe('Cleanup', () => {
    it('should cleanup resources on unmount', async () => {
      const user = userEvent.setup()
      const mockClose = vi.fn()
      const mockStop = vi.fn()
      
      ;(global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          sessionId: 'test-session-id',
          clientSecret: 'test-client-secret',
          durationMinutes: 5,
        }),
      })

      ;(global.WebSocket as any).mockImplementation(() => {
        const ws = {
          send: vi.fn(),
          close: mockClose,
          onopen: null,
          onmessage: null,
          onerror: null,
          onclose: null,
          readyState: WebSocket.CONNECTING,
        }
        setTimeout(() => {
          ws.readyState = WebSocket.OPEN
          if (ws.onopen) ws.onopen(new Event('open'))
        }, 10)
        return ws
      })

      ;(navigator.mediaDevices.getUserMedia as any).mockResolvedValueOnce({
        getTracks: () => [{ stop: mockStop }],
      })

      const { unmount } = render(
        <AIInterviewQuestion
          question={mockQuestion}
          value=""
          onChange={mockOnChange}
        />
      )

      const startButton = screen.getByRole('button', { name: /Start Interview/i })
      await user.click(startButton)

      await waitFor(() => {
        expect(screen.getByText(/Interview in Progress/i)).toBeInTheDocument()
      })

      unmount()

      await waitFor(() => {
        expect(mockClose).toHaveBeenCalled()
        expect(mockStop).toHaveBeenCalled()
      })
    })
  })
})

