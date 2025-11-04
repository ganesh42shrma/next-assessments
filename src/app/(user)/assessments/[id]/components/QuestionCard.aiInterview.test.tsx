import { describe, it, expect, beforeEach, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import QuestionCard from '@/app/(user)/assessments/[id]/components/QuestionCard'

// Mock question components
vi.mock('@/components/questions/AIInterviewQuestion', () => ({
  default: ({ question }: any) => (
    <div data-testid="ai-interview-component">
      AI Interview: {question.prompt}
    </div>
  ),
}))

describe('QuestionCard AI Interview Integration', () => {
  it('renders AI Interview component for ai-interview type', () => {
    const mockQuestion = {
      _id: 'test-id',
      type: 'ai-interview',
      prompt: 'Test interview question',
      maxScore: 10,
    }

    render(
      <QuestionCard
        question={mockQuestion}
        index={0}
        value=""
        onChange={() => {}}
      />
    )

    expect(screen.getByTestId('ai-interview-component')).toBeInTheDocument()
    expect(screen.getByText(/AI_INTERVIEW/i)).toBeInTheDocument()
  })
})

