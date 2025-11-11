import { gradeResponse, checkForPII, checkForToxicity } from '@/lib/aiEvaluator'
import logger from '@/lib/logger'

export async function gradeTextQuestion(question: any, answer: string): Promise<{ score: number; aiFeedback: any }> {
  if (!answer.trim()) {
    return {
      score: 0,
      aiFeedback: {
        correctness: 'Incorrect',
        score: 0,
        rationale: 'No answer provided',
        suggestions: ['Please provide a response to the question'],
        flaggedIssues: [],
      },
    }
  }

  try {
    const [toxicityIssues, piiIssues] = await Promise.all([
      checkForToxicity(answer),
      checkForPII(answer),
    ])

    const flaggedIssues = [...toxicityIssues, ...piiIssues]

    const aiFeedback = await gradeResponse(question, answer)

    logger.debug('📋 AI Feedback from gradeResponse', {
      hasFeedback: !!aiFeedback,
      correctness: aiFeedback?.correctness,
      score: aiFeedback?.score,
      rationaleLength: aiFeedback?.rationale?.length || 0,
      suggestionsCount: aiFeedback?.suggestions?.length || 0,
    })

    let adjustedScore = aiFeedback.score
    if (flaggedIssues.length > 0) {
      adjustedScore = Math.max(0, adjustedScore * 0.5)
    }

    const feedbackWithFlags = {
      ...aiFeedback,
      flaggedIssues,
    }

    logger.debug('📤 Returning from gradeText', {
      score: Math.round(adjustedScore),
      aiFeedbackScore: aiFeedback.score,
      hasAiFeedback: !!feedbackWithFlags,
      aiFeedbackKeys: feedbackWithFlags ? Object.keys(feedbackWithFlags) : [],
    })

    return {
      score: Math.round(adjustedScore),
      aiFeedback: feedbackWithFlags,
    }
  } catch (error) {
    logger.error('Error grading text', { error })
    return {
      score: 0,
      aiFeedback: {
        correctness: 'Incorrect',
        score: 0,
        rationale: 'Error occurred during grading',
        suggestions: ['Please try again or contact support'],
        flaggedIssues: [],
      },
    }
  }
}


