import { NextResponse } from 'next/server'
import { auth } from '@/app/api/auth/[...nextauth]/route'
import connectDB from '@/lib/db'
import GenerationJob from '@/models/GenerationJob'
import { getTenantFromUserId } from '@/lib/tenant'

export async function POST(req: Request) {
  await connectDB()

  const session = await auth()
  if (!session || (session.user.role !== 'admin' && session.user.role !== 'superadmin')) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  // Get tenant context
  const tenant = await getTenantFromUserId((session as any).user.id)
  if (!tenant && session.user.role !== 'superadmin') {
    return NextResponse.json({ error: 'Invalid organization' }, { status: 403 })
  }

  const body = await req.json()
  const { jdText, questionCounts, difficulty, techStack, codeLanguages } = body || {}

  // Basic server-side validation and logging for counts
  const safeCounts = {
    mcq: Math.max(0, Number(questionCounts?.mcq ?? 0) | 0),
    short: Math.max(0, Number(questionCounts?.short ?? 0) | 0),
    scenario: Math.max(0, Number(questionCounts?.scenario ?? 0) | 0),
    code: Math.max(0, Number(questionCounts?.code ?? 0) | 0),
    audio: Math.max(0, Number(questionCounts?.audio ?? 0) | 0),
  }
  const totalQuestions = Object.values(safeCounts).reduce((a, b) => a + b, 0)
  if (totalQuestions === 0 || totalQuestions > 20) {
    console.warn('[AI-GEN] Invalid total requested', { safeCounts, totalQuestions })
    return NextResponse.json({ error: 'Total questions must be between 1 and 20' }, { status: 400 })
  }

  console.log('[AI-GEN] Create job', {
    difficulty,
    techStack,
    codeLanguages,
    counts: safeCounts,
    totalQuestions,
  })

  const jobId = `job_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`

  await GenerationJob.create({
    jobId,
    adminId: (session as any).user.id,
    organization: tenant?.organizationId || null,
    status: 'initiating',
    config: { jdText, questionCounts: safeCounts, difficulty, techStack, codeLanguages },
    progress: { total: totalQuestions, completed: 0, failed: 0 },
  })

  return NextResponse.json({ jobId, status: 'initiating' })
}


