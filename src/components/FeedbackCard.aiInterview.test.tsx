import { describe, it, expect, beforeEach, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import FeedbackCard from '@/components/FeedbackCard'

describe('FeedbackCard AI Interview Display', () => {
  it('displays user feedback for AI Interview', () => {
    const question = {
      _id: 'test-id',
      type: 'ai-interview',
      prompt: 'Test interview',
      maxScore: 10,
    }

    const aiInterviewResult = {
      userFeedback: 'Great interview!',
      detailedFeedback: 'Detailed analysis...',
      evaluation: {
        communication: 8,
        technicalKnowledge: 7,
        problemSolving: 8,
        overallScore: 7,
      },
    }

    render(
      <FeedbackCard
        question={question}
        userAnswer=""
        score={7}
        maxScore={10}
        aiInterviewResult={aiInterviewResult}
        questionNumber={1}
        showDetailedFeedback={false}
      />
    )

    expect(screen.getByText(/Great interview!/i)).toBeInTheDocument()
    expect(screen.getByText(/7\/10/i)).toBeInTheDocument()
  })

  it('displays detailed feedback for HR/Admin', () => {
    const question = {
      _id: 'test-id',
      type: 'ai-interview',
      prompt: 'Test interview',
      maxScore: 10,
    }

    const aiInterviewResult = {
      userFeedback: 'Great interview!',
      detailedFeedback: 'Detailed analysis for HR',
      evaluation: {
        communication: 8,
        technicalKnowledge: 7,
        problemSolving: 8,
        overallScore: 7,
      },
    }

    render(
      <FeedbackCard
        question={question}
        userAnswer=""
        score={7}
        maxScore={10}
        aiInterviewResult={aiInterviewResult}
        questionNumber={1}
        showDetailedFeedback={true}
      />
    )

    expect(screen.getByText(/Detailed analysis for HR/i)).toBeInTheDocument()
    expect(screen.getByText(/Communication:/i)).toBeInTheDocument()
    expect(screen.getByText(/Technical Knowledge:/i)).toBeInTheDocument()
  })

  it('displays evaluation scores', () => {
    const question = {
      _id: 'test-id',
      type: 'ai-interview',
      prompt: 'Test interview',
      maxScore: 10,
    }

    const aiInterviewResult = {
      userFeedback: 'Test',
      evaluation: {
        communication: 8,
        technicalKnowledge: 7,
        problemSolving: 8,
        overallScore: 7,
      },
    }

    render(
      <FeedbackCard
        question={question}
        userAnswer=""
        score={7}
        maxScore={10}
        aiInterviewResult={aiInterviewResult}
        questionNumber={1}
      />
    )

    expect(screen.getByText(/8\/10/i)).toBeInTheDocument() // Communication
    expect(screen.getByText(/7\/10/i)).toBeInTheDocument() // Technical Knowledge
  })
})

