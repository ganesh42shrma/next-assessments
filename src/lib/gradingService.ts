import connectDB from '@/lib/db'
import Submission from '@/models/Submission'
import Question from '@/models/Question'
import { createGradingPrompt, generateOverallFeedback } from '@/lib/aiEvaluator'
import { gradeCodeQuestion } from '@/lib/grading/code'
import { gradeTextQuestion } from '@/lib/grading/text'
import { gradeAudioQuestion } from '@/lib/grading/audio'
import { gradeAiInterviewQuestion } from '@/lib/grading/aiInterview'
import { gradeMCQ } from '@/lib/grading/mcq'
import logger from '@/lib/logger'
import { AppError } from '@/utils/errorHandler'

export async function gradeSubmission(submissionId: string) {
  try {
    await connectDB()

    const submission = await Submission.findById(submissionId)
      .populate('assignment', 'title duration')
      .populate('user', 'name email')

    if (!submission) {
      throw new AppError('Submission not found', 404)
    }

    if (submission.feedbackGenerated) {
      throw new AppError('Submission already graded', 400)
    }

    const questionIds = submission.responses.map((r: any) => r.questionId)
    const questions = await Question.find({ _id: { $in: questionIds } })

    const questionMap = new Map(questions.map(q => [q._id.toString(), q]))

    let totalScore = 0
    const maxTotalScore = submission.maxTotalScore || questions.reduce((sum, q) => sum + q.maxScore, 0)

    // Log question weights/marks before grading
    logger.info('📊 Starting grading - Question weights/marks breakdown', {
      submissionId: submission._id.toString(),
      userId: submission.user._id?.toString(),
      assignmentId: submission.assignment._id?.toString(),
      totalQuestions: questions.length,
      maxTotalScore,
      questionBreakdown: questions.map((q: any, idx: number) => ({
        questionNumber: idx + 1,
        questionId: q._id.toString(),
        type: q.type,
        maxScore: q.maxScore,
        weight: maxTotalScore > 0 ? `${((q.maxScore / maxTotalScore) * 100).toFixed(1)}%` : '0%',
      })),
    })

    for (let i = 0; i < submission.responses.length; i++) {
      const response = submission.responses[i]
      const question = questionMap.get(response.questionId.toString())

      logger.debug(`=== Grading Question ${i + 1} ===`, {
        questionId: response.questionId,
        questionType: question?.type,
        answerPreview: `${response.answer}`.substring(0, 200),
      })

      if (!question) {
        logger.error(`Question not found for response ${i}`, {
          submissionId: submission._id.toString(),
          questionId: response.questionId,
        })
        continue
      }

      let score = 0
      let aiFeedback = null
      let judge0Result = null

      try {
        const gradingStartTime = Date.now()
        
        switch (question.type) {
          case 'mcq':
            logger.info(`📝 Grading MCQ Question ${i + 1}`, {
              submissionId: submission._id.toString(),
              questionId: question._id.toString(),
              questionNumber: i + 1,
              maxScore: question.maxScore,
              answerKey: question.answerKey,
              userAnswer: response.answer,
              gradingMethod: 'Auto-graded (answer comparison)',
              aiFeedbackUsed: false,
            })
            score = gradeMCQ(question, response.answer)
            logger.info(`✅ MCQ Question ${i + 1} - Marks awarded`, {
              submissionId: submission._id.toString(),
              questionId: question._id.toString(),
              questionNumber: i + 1,
              marksAwarded: score,
              maxMarks: question.maxScore,
              percentage: question.maxScore > 0 ? `${((score / question.maxScore) * 100).toFixed(1)}%` : '0%',
            })
            break

          case 'code':
            logger.info(`📝 Grading Code Question ${i + 1}`, {
              submissionId: submission._id.toString(),
              questionId: question._id.toString(),
              questionNumber: i + 1,
              maxScore: question.maxScore,
              gradingMethod: 'Judge0 (code execution) + AI feedback',
              aiFeedbackUsed: true,
              aiFeedbackAPI: 'Hugging Face Inference API',
              aiFeedbackModel: process.env.HUGGINGFACE_MODEL || 'moonshotai/Kimi-K2-Instruct',
            })
            const codeResult = await gradeCodeQuestion(question, response.answer)
            score = codeResult.score
            judge0Result = codeResult.judge0Result
            aiFeedback = codeResult.aiFeedback || null
            logger.info(`✅ Code Question ${i + 1} - Marks awarded`, {
              submissionId: submission._id.toString(),
              questionId: question._id.toString(),
              questionNumber: i + 1,
              marksAwarded: score,
              maxMarks: question.maxScore,
              percentage: question.maxScore > 0 ? `${((score / question.maxScore) * 100).toFixed(1)}%` : '0%',
              judge0TestsPassed: judge0Result?.passedTests,
              judge0TotalTests: judge0Result?.totalTests,
              aiFeedbackGenerated: !!aiFeedback,
              duration: `${Date.now() - gradingStartTime}ms`,
            })
            break

          case 'short':
          case 'scenario':
            logger.info(`📝 Grading Text Question ${i + 1} (${question.type})`, {
              submissionId: submission._id.toString(),
              questionId: question._id.toString(),
              questionNumber: i + 1,
              maxScore: question.maxScore,
              gradingMethod: 'AI grading',
              aiFeedbackUsed: true,
              aiFeedbackAPI: 'Hugging Face Inference API',
              aiFeedbackModel: process.env.HUGGINGFACE_MODEL || 'moonshotai/Kimi-K2-Instruct',
              aiFeedbackEndpoint: 'https://api-inference.huggingface.co/models/{model}',
            })
            const textResult = await gradeTextQuestion(question, response.answer)
            score = textResult.score
            aiFeedback = textResult.aiFeedback
            logger.info(`✅ Text Question ${i + 1} - Marks awarded`, {
              submissionId: submission._id.toString(),
              questionId: question._id.toString(),
              questionNumber: i + 1,
              marksAwarded: score,
              maxMarks: question.maxScore,
              percentage: question.maxScore > 0 ? `${((score / question.maxScore) * 100).toFixed(1)}%` : '0%',
              aiFeedbackCorrectness: aiFeedback?.correctness,
              duration: `${Date.now() - gradingStartTime}ms`,
            })
            break

          case 'audio':
            logger.info(`📝 Grading Audio Question ${i + 1}`, {
              submissionId: submission._id.toString(),
              questionId: question._id.toString(),
              questionNumber: i + 1,
              maxScore: question.maxScore,
              gradingMethod: 'AI grading (transcription + evaluation)',
              aiFeedbackUsed: true,
              aiFeedbackAPI: 'Hugging Face Inference API',
              aiFeedbackModel: process.env.HUGGINGFACE_MODEL || 'moonshotai/Kimi-K2-Instruct',
              aiFeedbackEndpoint: 'https://api-inference.huggingface.co/models/{model}',
            })
            const audioResult = await gradeAudioQuestion(question, response.answer)
            score = audioResult.score
            aiFeedback = audioResult.aiFeedback
            logger.info(`✅ Audio Question ${i + 1} - Marks awarded`, {
              submissionId: submission._id.toString(),
              questionId: question._id.toString(),
              questionNumber: i + 1,
              marksAwarded: score,
              maxMarks: question.maxScore,
              percentage: question.maxScore > 0 ? `${((score / question.maxScore) * 100).toFixed(1)}%` : '0%',
              aiFeedbackCorrectness: aiFeedback?.correctness,
              duration: `${Date.now() - gradingStartTime}ms`,
            })
            break

          case 'ai-interview':
            logger.info(`📝 Grading AI Interview Question ${i + 1}`, {
              submissionId: submission._id.toString(),
              questionId: question._id.toString(),
              questionNumber: i + 1,
              maxScore: question.maxScore,
              gradingMethod: 'OpenAI Realtime API',
              aiFeedbackUsed: true,
              aiFeedbackAPI: 'OpenAI Realtime API',
              aiFeedbackEndpoint: '/api/openai/realtime/session',
            })
            const interviewResult = await gradeAiInterviewQuestion(question, response.answer)
            score = interviewResult.score
            // AI Interview results are stored in aiInterviewResult, not aiFeedback
            if (interviewResult.aiInterviewResult) {
              submission.responses[i].aiInterviewResult = interviewResult.aiInterviewResult as any
            }
            logger.info(`✅ AI Interview Question ${i + 1} - Marks awarded`, {
              submissionId: submission._id.toString(),
              questionId: question._id.toString(),
              questionNumber: i + 1,
              marksAwarded: score,
              maxMarks: question.maxScore,
              percentage: question.maxScore > 0 ? `${((score / question.maxScore) * 100).toFixed(1)}%` : '0%',
              duration: `${Date.now() - gradingStartTime}ms`,
            })
            break

          default:
            logger.error(`❌ Unknown question type: ${question.type}`, {
              submissionId: submission._id.toString(),
              questionId: question._id.toString(),
              questionNumber: i + 1,
            })
            score = 0
        }

        submission.responses[i].score = score
        submission.responses[i].markModified('score')
        
        if (aiFeedback !== null && aiFeedback !== undefined) {
          logger.info(`💾 Saving AI feedback for question ${i + 1}`, {
            submissionId: submission._id.toString(),
            questionId: question._id.toString(),
            questionNumber: i + 1,
            aiFeedbackCorrectness: aiFeedback?.correctness,
            aiFeedbackScore: aiFeedback?.score,
            aiFeedbackKeys: Object.keys(aiFeedback || {}),
          })
          submission.responses[i].aiFeedback = aiFeedback as any
          submission.responses[i].markModified('aiFeedback')
        } else {
          logger.warn(`⚠️ AI feedback is null/undefined for question ${i + 1}`, {
            submissionId: submission._id.toString(),
            questionId: question._id.toString(),
            questionNumber: i + 1,
            aiFeedbackValue: aiFeedback,
            aiFeedbackType: typeof aiFeedback,
          })
        }
        if (judge0Result !== null) {
          submission.responses[i].judge0Result = judge0Result as any
          submission.responses[i].markModified('judge0Result')
        }

        if (question.type === 'short' || question.type === 'scenario' || question.type === 'audio' || question.type === 'code') {
          const promptUsed = await createGradingPrompt(question, response.answer)
          submission.responses[i].aiInput = {
            model: process.env.HUGGINGFACE_MODEL || 'codellama/CodeLlama-7b-Instruct-hf',
            prompt: String(promptUsed),
          } as any
        }

        totalScore += score
      } catch (error) {
        logger.error(`❌ Error grading question ${i + 1}`, {
          submissionId: submission._id.toString(),
          questionId: question._id.toString(),
          questionNumber: i + 1,
          error: error instanceof Error ? error.message : String(error),
          stack: error instanceof Error ? error.stack : undefined,
        })
      }
    }
    
    logger.info('📊 Grading Summary - Final Marks Breakdown', {
      submissionId: submission._id.toString(),
      userId: submission.user._id?.toString(),
      assignmentId: submission.assignment._id?.toString(),
      totalScore,
      maxTotalScore,
      percentage: maxTotalScore > 0 ? `${((totalScore / maxTotalScore) * 100).toFixed(1)}%` : '0%',
      questionMarks: submission.responses.map((r: any, idx: number) => {
        const q = questionMap.get(r.questionId?.toString())
        return {
          questionNumber: idx + 1,
          questionId: r.questionId?.toString(),
          type: q?.type || 'unknown',
          marksAwarded: r.score || 0,
          maxMarks: q?.maxScore || 0,
          percentage: q?.maxScore > 0 ? `${(((r.score || 0) / q.maxScore) * 100).toFixed(1)}%` : '0%',
        }
      }),
    })

    let overallFeedback = null
    try {
      logger.info('Generating overall assessment feedback...')
      const assignmentTitle = (submission.assignment as any)?.title || 'Assessment'
      
      // Match questions with responses by questionId to ensure correct ordering
      const questionData: Array<{ prompt: string; type: string; maxScore: number }> = []
      const responseData: Array<{
        answer: string
        score: number
        aiFeedback?: any
        aiInterviewResult?: any
      }> = []
      
      for (const response of submission.responses) {
        const question = questionMap.get(response.questionId.toString())
        if (question) {
          questionData.push({
            prompt: question.prompt || '',
            type: question.type || 'unknown',
            maxScore: question.maxScore || 0,
          })
          responseData.push({
            answer: response.answer || '',
            score: response.score || 0,
            aiFeedback: response.aiFeedback || undefined,
            aiInterviewResult: response.aiInterviewResult || undefined,
          })
        }
      }
      
      overallFeedback = await generateOverallFeedback(
        assignmentTitle,
        questionData,
        responseData,
        totalScore,
        maxTotalScore
      )
      logger.info('✅ Overall feedback generated successfully')
      logger.info('✅ Overall feedback generated', {
        submissionId: submission._id.toString(),
        hasUserFeedback: !!overallFeedback?.userFeedback,
        hasHrSummary: !!overallFeedback?.hrSummary,
        strengthsCount: overallFeedback?.strengths?.length || 0,
        weaknessesCount: overallFeedback?.weaknesses?.length || 0,
        recommendationsCount: overallFeedback?.recommendations?.length || 0,
      })
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error)
      logger.error('❌ Error generating overall feedback', { errorMessage })
      logger.error('❌ Failed to generate overall feedback', {
        submissionId: submission._id.toString(),
        error: errorMessage,
      })
      // Continue without overall feedback - it's not critical
      // The fallback feedback will be used
    }

    // Update submission
    submission.totalScore = totalScore
    submission.maxTotalScore = maxTotalScore
    submission.feedbackGenerated = true
    if (overallFeedback) {
      submission.overallFeedback = overallFeedback as any
    }
    
    // Mark responses array as modified to ensure subdocument changes are saved
    submission.markModified('responses')
    
    // Log scores before saving to verify they're set correctly
    logger.info('💾 Saving submission with scores', {
      submissionId: submission._id.toString(),
      totalScore,
      maxTotalScore,
      responseScores: submission.responses.map((r: any, idx: number) => ({
        index: idx,
        questionId: r.questionId?.toString(),
        score: r.score,
        scoreType: typeof r.score,
      })),
    })
    
    await submission.save()
    
    // Verify scores were saved by reading back from DB
    const savedSubmission = await Submission.findById(submission._id).lean() as any
    logger.info('✅ Verification: Scores after save', {
      submissionId: submission._id.toString(),
      responseScores: savedSubmission?.responses?.map((r: any, idx: number) => ({
        index: idx,
        questionId: r.questionId?.toString(),
        score: r.score,
        scoreType: typeof r.score,
      })),
    })

    return {
      submission,
      totalScore,
      maxTotalScore,
      percentage: maxTotalScore > 0 ? Math.round((totalScore / maxTotalScore) * 100) : 0,
      overallFeedback,
    }
  } catch (error) {
    logger.error('Error in grading service', { error })
    throw error
  }
}

