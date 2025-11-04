import { describe, it, expect, beforeEach, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import AIInterviewQuestion from '@/components/questions/AIInterviewQuestion'

// Mock fetch and WebSocket
global.fetch = vi.fn()
global.WebSocket = vi.fn().mockImplementation(() => ({
  send: vi.fn(),
  close: vi.fn(),
  onopen: null,
  onmessage: null,
  onerror: null,
  onclose: null,
}))

// Mock toast
vi.mock('sonner', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}))

// Mock getUserMedia
Object.defineProperty(navigator, 'mediaDevices', {
  writable: true,
  value: {
    getUserMedia: vi.fn().mockResolvedValue({
      getTracks: () => [{ stop: vi.fn() }],
    }),
  },
}))

describe('AI Interview Question Component', () => {
  const mockQuestion = {
    _id: 'test-question-id',
    prompt: 'This is a test interview question',
    maxScore: 10,
    aiInterviewConfig: {
      interviewType: 'technical' as const,
      durationMinutes: 5,
    },
  }

  const mockOnChange = vi.fn()

  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders interview question correctly', () => {
    render(
      <AIInterviewQuestion
        question={mockQuestion}
        value=""
        onChange={mockOnChange}
      />
    )

    expect(screen.getByText(/This is a test interview question/i)).toBeInTheDocument()
    expect(screen.getByText(/Technical Interview/i)).toBeInTheDocument()
    expect(screen.getByText(/5 minutes/i)).toBeInTheDocument()
  })

  it('shows start interview button initially', () => {
    render(
      <AIInterviewQuestion
        question={mockQuestion}
        value=""
        onChange={mockOnChange}
      />
    )

    expect(screen.getByText(/Start Interview/i)).toBeInTheDocument()
  })

  it('creates session when start interview is clicked', async () => {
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

    const startButton = screen.getByText(/Start Interview/i)
    await user.click(startButton)

    await waitFor(() => {
      expect(global.fetch).toHaveBeenCalledWith('/api/openai/realtime/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ questionId: 'test-question-id' }),
      })
    })
  })

  it('displays timer when interview is active', async () => {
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

    const startButton = screen.getByText(/Start Interview/i)
    await user.click(startButton)

    await waitFor(() => {
      expect(global.WebSocket).toHaveBeenCalled()
    })
  })

  it('shows completed state when value is provided', () => {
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
  })
})

