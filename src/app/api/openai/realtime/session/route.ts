import { NextRequest, NextResponse } from 'next/server'
import { getToken } from 'next-auth/jwt'
import { createRealtimeSession, generateInterviewSystemPrompt } from '@/lib/openaiRealtime'
import { AppError, handleError } from '@/utils/errorHandler'
import connectDB from '@/lib/db'
import Question from '@/models/Question'

/**
 * POST /api/openai/realtime/session
 * Create a new OpenAI Realtime API session for an interview
 */
export async function POST(request: NextRequest) {
  try {
    const token = await getToken({ req: request, secret: process.env.NEXTAUTH_SECRET })
    
    if (!token) {
      throw new AppError('Authentication required', 401)
    }

    const body = await request.json()
    const { questionId } = body

    if (!questionId) {
      throw new AppError('Question ID is required', 400)
    }

    await connectDB()

    // Fetch question to get interview configuration
    const question = await Question.findById(questionId)
    if (!question) {
      throw new AppError('Question not found', 404)
    }

    if (question.type !== 'ai-interview') {
      throw new AppError('Question is not an AI Interview question', 400)
    }

    if (!question.aiInterviewConfig) {
      throw new AppError('AI Interview configuration not found', 400)
    }

    // Generate system prompt based on interview type
    const systemPrompt = await generateInterviewSystemPrompt(
      question.aiInterviewConfig.interviewType,
      question.aiInterviewConfig.customPrompt,
      question.prompt
    )

    // Create Realtime session
    const session = await createRealtimeSession({
      instructions: systemPrompt,
      model: 'gpt-4o-realtime-preview-2024-10-01',
      voice: 'alloy',
      temperature: 0.8,
    })

    return NextResponse.json({
      sessionId: session.sessionId,
      clientSecret: session.clientSecret,
      durationMinutes: question.aiInterviewConfig.durationMinutes,
    })
  } catch (error) {
    const { message, statusCode } = handleError(error)
    return NextResponse.json(
      { error: message },
      { status: statusCode }
    )
  }
}

