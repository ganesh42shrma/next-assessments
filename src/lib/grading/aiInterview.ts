import { generateInterviewFeedback } from '@/lib/openaiRealtime'
import logger from '@/lib/logger'

export async function gradeAiInterviewQuestion(
  question: any,
  answer: string
): Promise<{ score: number; aiInterviewResult?: any }> {
  if (!answer.trim()) {
    return {
      score: 0,
      aiInterviewResult: {
        transcript: '',
        duration: 0,
        startedAt: new Date(),
        endedAt: new Date(),
        userFeedback: 'Interview not completed',
        detailedFeedback: 'No interview data recorded',
        evaluation: {
          communication: 0,
          technicalKnowledge: 0,
          problemSolving: 0,
          overallScore: 0,
        },
      },
    }
  }

  try {
    let interviewData: any = {}
    try {
      interviewData = JSON.parse(answer)
    } catch {
      interviewData = { transcript: answer }
    }

    if (interviewData.feedback) {
      const evaluation = interviewData.feedback.evaluation || {
        communication: 5,
        technicalKnowledge: 5,
        problemSolving: 5,
        overallScore: 5,
      }

      const score = Math.round((evaluation.overallScore / 10) * question.maxScore)

      return {
        score,
        aiInterviewResult: {
          transcript: interviewData.transcript || '',
          duration: interviewData.duration || 0,
          startedAt: interviewData.startedAt ? new Date(interviewData.startedAt) : new Date(),
          endedAt: interviewData.endedAt ? new Date(interviewData.endedAt) : new Date(),
          userFeedback: interviewData.feedback.userFeedback || 'Thank you for completing the interview.',
          detailedFeedback: interviewData.feedback.detailedFeedback || 'Analysis pending.',
          evaluation: {
            communication: Math.max(0, Math.min(10, Math.round(evaluation.communication || 5))),
            technicalKnowledge: Math.max(0, Math.min(10, Math.round(evaluation.technicalKnowledge || 5))),
            problemSolving: Math.max(0, Math.min(10, Math.round(evaluation.problemSolving || 5))),
            overallScore: Math.max(0, Math.min(10, Math.round(evaluation.overallScore || 5))),
          },
        },
      }
    }

    const transcript = interviewData.transcript || answer
    const duration = interviewData.duration || 0

    try {
      const feedback = await generateInterviewFeedback(
        transcript,
        question.aiInterviewConfig?.interviewType || 'mixed',
        duration
      )

      const score = Math.round((feedback.evaluation.overallScore / 10) * question.maxScore)

      return {
        score,
        aiInterviewResult: {
          transcript,
          duration,
          startedAt: interviewData.startedAt ? new Date(interviewData.startedAt) : new Date(),
          endedAt: interviewData.endedAt ? new Date(interviewData.endedAt) : new Date(),
          userFeedback: feedback.userFeedback,
          detailedFeedback: feedback.detailedFeedback,
          evaluation: feedback.evaluation,
        },
      }
    } catch (feedbackError) {
      logger.error('Error generating feedback in grading service', { feedbackError })
      const evaluation = {
        communication: 5,
        technicalKnowledge: 5,
        problemSolving: 5,
        overallScore: 5,
      }

      const score = Math.round((evaluation.overallScore / 10) * question.maxScore)

      return {
        score,
        aiInterviewResult: {
          transcript,
          duration,
          startedAt: interviewData.startedAt ? new Date(interviewData.startedAt) : new Date(),
          endedAt: interviewData.endedAt ? new Date(interviewData.endedAt) : new Date(),
          userFeedback: 'Thank you for completing the interview. Feedback will be available shortly.',
          detailedFeedback: 'Interview completed. Analysis pending.',
          evaluation,
        },
      }
    }
  } catch (error) {
    logger.error('Error grading AI Interview', { error })
    return {
      score: 0,
      aiInterviewResult: {
        transcript: '',
        duration: 0,
        startedAt: new Date(),
        endedAt: new Date(),
        userFeedback: 'Error processing interview',
        detailedFeedback: 'Failed to process interview data',
        evaluation: {
          communication: 0,
          technicalKnowledge: 0,
          problemSolving: 0,
          overallScore: 0,
        },
      },
    }
  }
}


