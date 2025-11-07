import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/app/api/auth/[...nextauth]/route'
import connectDB from '@/lib/db'
import GenerationJob from '@/models/GenerationJob'
import Question from '@/models/Question'
import { generateQuestionWithAI } from '@/lib/services/aiQuestionGenerator'
import { withApiLogger, apiLogger } from '@/lib/apiLogger'

async function handleGET(_req: NextRequest, ctx: { params: Promise<{ jobId: string }> }) {
  await connectDB()
  const session = await auth()
  if (!session || session.user.role !== 'admin') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { jobId } = await ctx.params
  const job = (await GenerationJob.findOne({ jobId })
    .populate({
      path: 'generatedQuestions',
      select: 'title prompt type options answerKey maxScore codeConfigs language',
    })
    .lean()) as any

  if (!job) {
    return NextResponse.json({ error: 'Job not found' }, { status: 404 })
  }

  return NextResponse.json({
    jobId: (job as any).jobId,
    status: (job as any).status,
    progress: (job as any).progress,
    questions: (job as any).generatedQuestions,
    errors: (job as any).errors || [],
  })
}

async function handlePOST(_req: NextRequest, ctx: { params: Promise<{ jobId: string }> }) {
  await connectDB()
  const session = await auth()
  if (!session || session.user.role !== 'admin') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { jobId } = await ctx.params
  const job = (await GenerationJob.findOne({ jobId }).lean()) as any
  if (!job) {
    return NextResponse.json({ error: 'Job not found' }, { status: 404 })
  }

  if (job.status === 'completed' || job.status === 'failed') {
    return NextResponse.json({ status: job.status })
  }

  // Determine remaining counts by type
  const desired = job.config?.questionCounts || { mcq: 0, short: 0, scenario: 0, code: 0, audio: 0 }
  const existing = await Question.countDocuments({ _id: { $in: job.generatedQuestions } })
  const remainingTotal = Math.max(0, (job.progress?.total || 0) - (job.progress?.completed || 0) - (job.progress?.failed || 0))
  const batchSize = Math.min(1, remainingTotal)

  // Count already generated per type
  const perTypeCounts = await Question.aggregate([
    { $match: { _id: { $in: job.generatedQuestions } } },
    { $group: { _id: '$type', count: { $sum: 1 } } },
  ])
  const done: Record<string, number> = { mcq: 0, short: 0, scenario: 0, code: 0, audio: 0 }
  perTypeCounts.forEach((x: any) => { done[x._id] = x.count })

  let completedInc = 0
  let failedInc = 0
  const errors: string[] = []

  // Advance up to batchSize items
  const typesOrder = ['mcq', 'short', 'scenario', 'code', 'audio'] as const
  for (let i = 0; i < batchSize; i++) {
    const nextType = typesOrder.find((t) => (desired as any)[t] > (done as any)[t])
    if (!nextType) break
    try {
      apiLogger.debug('AI Generation: Generating item', { jobId, nextType, progress: job.progress, desired, done })
      const data = await generateQuestionWithAI({
        type: nextType as any,
        jdText: job.config.jdText || '',
        difficulty: (job.config.difficulty as any) || 'medium',
        techStack: job.config.techStack || [],
        codeLanguages: job.config.codeLanguages || ['javascript'],
      })
      const q = await Question.create({ ...data, createdBy: job.adminId, isAIGenerated: true })
      await GenerationJob.updateOne(
        { jobId },
        { $push: { generatedQuestions: q._id } }
      )
      ;(done as any)[nextType] = ((done as any)[nextType] || 0) + 1
      completedInc += 1
      apiLogger.info('AI Generation: Question generated', { jobId, nextType, newCounts: done })
    } catch (e: any) {
      errors.push(`Failed to generate ${nextType}: ${e?.message || String(e)}`)
      apiLogger.warn('AI Generation: Generation failed', { jobId, nextType, error: e?.message || String(e) })
      failedInc += 1
    }
  }

  // Re-read current progress to compute capped totals (avoid overshoot under concurrency)
  const fresh = (await GenerationJob.findOne({ jobId }, { progress: 1 }).lean()) as any
  const total = fresh?.progress?.total || job.progress?.total || 0
  const currentCompleted = fresh?.progress?.completed || 0
  const currentFailed = fresh?.progress?.failed || 0
  const nextCompleted = Math.min(total, currentCompleted + completedInc)
  const remainingAfterCompleted = Math.max(0, total - nextCompleted)
  const nextFailed = Math.min(remainingAfterCompleted, currentFailed + failedInc)
  const status = nextCompleted + nextFailed >= total ? 'completed' : 'in_progress'
  apiLogger.info('AI Generation: Progress update', { jobId, total, nextCompleted, nextFailed, status })

  await GenerationJob.updateOne(
    { jobId },
    {
      $set: { status, 'progress.completed': nextCompleted, 'progress.failed': nextFailed },
      ...(errors.length ? { $push: { errors: { $each: errors } } } : {}),
    }
  )

  return NextResponse.json({ status })
}

export const GET = withApiLogger(handleGET)
export const POST = withApiLogger(handlePOST)


