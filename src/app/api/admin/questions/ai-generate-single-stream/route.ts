import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/app/api/auth/[...nextauth]/route'
import connectDB from '@/lib/db'
import { generateQuestionWithAI } from '@/lib/services/aiQuestionGenerator'
import { withApiLogger, apiLogger } from '@/lib/apiLogger'

async function handlePOST(req: NextRequest) {
  await connectDB()

  const session = await auth()
  if (!session || session.user.role !== 'admin') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const body = await req.json()
    const { type, jdText, difficulty, techStack, codeLanguages } = body

    if (!type) {
      return NextResponse.json({ error: 'Question type is required' }, { status: 400 })
    }

    apiLogger.info('AI Generation (Streaming): Single question generation started', {
      type,
      difficulty,
      adminId: (session as any).user.id,
    })

    // Create a readable stream
    const stream = new ReadableStream({
      async start(controller) {
        const encoder = new TextEncoder()

        try {
          // Generate question using AI
          const { question, meta } = await generateQuestionWithAI({
            type: type as any,
            jdText: jdText || 'General technical assessment question',
            difficulty: difficulty || 'medium',
            techStack: techStack || [],
            codeLanguages: codeLanguages || ['javascript'],
          })

          // Stream the prompt text word by word
          if (question.prompt) {
            const words = question.prompt.split(' ')
            for (const word of words) {
              const chunk = `data: ${JSON.stringify({ type: 'token', content: word + ' ' })}\n\n`
              controller.enqueue(encoder.encode(chunk))
              // Small delay to simulate streaming
              await new Promise(resolve => setTimeout(resolve, 30))
            }
          }

          // Send the complete data
          const completeChunk = `data: ${JSON.stringify({ 
            type: 'complete', 
            data: question,
            meta 
          })}\n\n`
          controller.enqueue(encoder.encode(completeChunk))

          // Send done signal
          controller.enqueue(encoder.encode('data: [DONE]\n\n'))
          controller.close()

          apiLogger.info('AI Generation (Streaming): Single question generated successfully', {
            type,
            difficulty,
            adminId: (session as any).user.id,
          })
        } catch (error: any) {
          apiLogger.error('AI Generation (Streaming): Error', { error: error.message })
          const errorChunk = `data: ${JSON.stringify({ 
            type: 'error', 
            message: error.message || 'Failed to generate question' 
          })}\n\n`
          controller.enqueue(encoder.encode(errorChunk))
          controller.close()
        }
      },
    })

    return new NextResponse(stream, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
      },
    })
  } catch (error: any) {
    apiLogger.error('AI Generation (Streaming): Error', { error: error.message })
    return NextResponse.json(
      { error: error.message || 'Failed to generate question' },
      { status: 500 }
    )
  }
}

export const POST = withApiLogger(handlePOST)

