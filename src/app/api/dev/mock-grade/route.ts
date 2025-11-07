import { NextRequest, NextResponse } from 'next/server'
import { getServerAuthToken } from '@/lib/authToken'
import { gradeResponse, createGradingPrompt } from '@/lib/aiEvaluator'
import { ROLES } from '@/utils/constants'
import { AppError } from '@/utils/errorHandler'
import { withApiLogger, apiLogger } from '@/lib/apiLogger'

async function handlePOST(request: NextRequest) {
  // CRITICAL: Disable this route in production
  if (process.env.NODE_ENV === 'production') {
    return NextResponse.json(
      { error: 'This endpoint is not available in production' },
      { status: 403 }
    )
  }

  try {
    // Require admin authentication
    const token = await getServerAuthToken(request)
    
    if (!token) {
      throw new AppError('Authentication required', 401)
    }

    if (token.role !== ROLES.ADMIN) {
      throw new AppError('Admin access required', 403)
    }

    const body = await request.json().catch(() => ({}))

    const question = {
      prompt: body?.prompt || 'Explain ACID properties in databases and why they matter.',
      type: body?.type || 'short',
      maxScore: typeof body?.maxScore === 'number' ? body.maxScore : 10,
      rubric: body?.rubric || {
        keywords: ['Atomicity', 'Consistency', 'Isolation', 'Durability'],
        mustInclude: ['ACID'],
        misconceptions: ['eventual consistency equals consistency'],
        partialCreditRules: { mentions_two_properties: 4, provides_example: 2 },
      },
    }

    const answer = body?.answer || 'ACID stands for Atomicity, Consistency, Isolation, Durability. It ensures reliable transactions.'

    // Enable mock mode explicitly for this route unless caller disables
    if (body?.useReal !== true) {
      process.env.MOCK_AI_GRADING = 'true'
    }

    const prompt = createGradingPrompt(question, answer)
    const startedAt = Date.now()
    const aiFeedback = await gradeResponse(question as any, answer)
    const durationMs = Date.now() - startedAt

    const raw = (globalThis as any).__lastAIRaw

    apiLogger.info('Dev mock grading completed', {
      mode: process.env.MOCK_AI_GRADING === 'true' ? 'mock' : 'real',
      durationMs,
      score: aiFeedback.score,
    })

    return NextResponse.json({
      ok: true,
      mode: process.env.MOCK_AI_GRADING === 'true' ? 'mock' : 'real',
      durationMs,
      prompt,
      aiFeedback,
      raw,
    })
  } catch (error) {
    const message = (error as Error)?.message || 'Unknown error'
    return NextResponse.json({ ok: false, error: message }, { status: 500 })
  }
}

export const POST = withApiLogger(handlePOST)

