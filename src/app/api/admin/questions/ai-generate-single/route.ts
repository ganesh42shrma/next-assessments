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

    // Generate question using AI
    const { question, meta } = await generateQuestionWithAI({
      type: type as any,
      jdText: jdText || 'General technical assessment question',
      difficulty: difficulty || 'medium',
      techStack: techStack || [],
      codeLanguages: codeLanguages || ['javascript'],
    })

    apiLogger.info('AI Generation: Single question generated', {
      type,
      difficulty,
      adminId: (session as any).user.id,
    })

    return NextResponse.json({ question, meta })
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Failed to generate question' },
      { status: 500 }
    )
  }
}

export const POST = withApiLogger(handlePOST)

