import { NextRequest, NextResponse } from 'next/server'
import { getToken } from 'next-auth/jwt'
import { generateInterviewFeedback } from '@/lib/openaiRealtime'
import { AppError, handleError } from '@/utils/errorHandler'
import connectDB from '@/lib/db'
import Question from '@/models/Question'

/**
 * POST /api/openai/interview/feedback
 * Generate feedback from interview transcript
 */
export async function POST(request: NextRequest) {
  try {
    const token = await getToken({ req: request, secret: process.env.NEXTAUTH_SECRET })
    
    if (!token) {
      throw new AppError('Authentication required', 401)
    }

    const body = await request.json()
    const { questionId, transcript, duration } = body

    if (!questionId || !transcript || !duration) {
      throw new AppError('Question ID, transcript, and duration are required', 400)
    }

    await connectDB()

    // Fetch question to get interview type
    const question = await Question.findById(questionId)
    if (!question) {
      throw new AppError('Question not found', 404)
    }

    if (question.type !== 'ai-interview' || !question.aiInterviewConfig) {
      throw new AppError('Invalid question type or configuration', 400)
    }

    // Generate feedback
    const feedback = await generateInterviewFeedback(
      transcript,
      question.aiInterviewConfig.interviewType,
      duration
    )

    return NextResponse.json(feedback)
  } catch (error) {
    const { message, statusCode } = handleError(error)
    return NextResponse.json(
      { error: message },
      { status: statusCode }
    )
  }
}

