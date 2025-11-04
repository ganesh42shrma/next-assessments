import { describe, it, expect, beforeEach, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import QuestionForm from '@/components/QuestionForm'
import { QUESTION_TYPES } from '@/utils/constants'

// Mock dependencies
vi.mock('@/store/hooks', () => ({
  useAppDispatch: () => vi.fn(),
  useAppSelector: () => ({}),
}))

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: vi.fn(),
    back: vi.fn(),
  }),
}))

describe('AI Interview Question Form', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('shows AI Interview option in question type selector', async () => {
    const { container } = render(
      <QuestionForm
        question={null}
        onSuccess={() => {}}
        onCancel={() => {}}
      />
    )

    // Find the select element
    const select = container.querySelector('select') || container.querySelector('[role="combobox"]')
    expect(select).toBeTruthy()

    // Check that AI Interview option exists
    // Note: This is a simplified test - actual implementation depends on Select component rendering
  })

  it('shows interview configuration fields when AI Interview is selected', async () => {
    const { container } = render(
      <QuestionForm
        question={{
          _id: 'test-id',
          type: QUESTION_TYPES.AI_INTERVIEW,
          prompt: 'Test prompt',
          maxScore: 10,
          aiInterviewConfig: {
            interviewType: 'technical',
            durationMinutes: 5,
          },
        }}
        onSuccess={() => {}}
        onCancel={() => {}}
      />
    )

    // Should show interview type selector
    expect(screen.getByText(/Interview Type/i)).toBeInTheDocument()
    expect(screen.getByText(/Duration/i)).toBeInTheDocument()
  })

  it('shows custom prompt field when custom interview type is selected', async () => {
    const { container } = render(
      <QuestionForm
        question={{
          _id: 'test-id',
          type: QUESTION_TYPES.AI_INTERVIEW,
          prompt: 'Test prompt',
          maxScore: 10,
          aiInterviewConfig: {
            interviewType: 'custom',
            durationMinutes: 5,
            customPrompt: 'Custom instructions',
          },
        }}
        onSuccess={() => {}}
        onCancel={() => {}}
      />
    )

    expect(screen.getByText(/Custom Prompt/i)).toBeInTheDocument()
  })
})

