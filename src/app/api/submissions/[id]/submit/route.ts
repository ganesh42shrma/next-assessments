import { NextRequest, NextResponse } from 'next/server'
import { getToken } from 'next-auth/jwt'
import connectDB from '@/lib/db'
import Submission from '@/models/Submission'
import Assignment from '@/models/Assignment'
import { gradeSubmission } from '@/lib/gradingService'
import { AppError, handleError } from '@/utils/errorHandler'

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const token = await getToken({ req: request, secret: process.env.NEXTAUTH_SECRET })
    const { id } = await context.params
    
    if (!token) {
      throw new AppError('Authentication required', 401)
    }

    const body = await request.json().catch(() => ({}))
    const { reason = 'completed', timeRemaining = 0 } = body

    await connectDB()

    const submission = await Submission.findById(id)
      .populate('assignment', 'title duration')
      .populate('user', 'name email')

    if (!submission) {
      throw new AppError('Submission not found', 404)
    }

    // Check if user owns this submission
    if (submission.user._id.toString() !== token.sub) {
      throw new AppError('Unauthorized', 403)
    }

    // Check if already submitted
    if (submission.submittedAt) {
      throw new AppError('Assessment already submitted', 400)
    }

    // Check if assignment is still active
    const assignment = await Assignment.findById(submission.assignment._id)
    if (assignment.status !== 'active') {
      throw new AppError('Assessment is no longer active', 400)
    }

    // Check if assignment has expired
    if (assignment.expiresAt && new Date() > assignment.expiresAt) {
      throw new AppError('Assessment has expired', 400)
    }

    // Mark as submitted
    submission.submittedAt = new Date()
    submission.submissionReason = reason
    submission.timeRemaining = Math.max(0, timeRemaining)
    await submission.save()

    // Trigger grading pipeline (async, but wait for it to complete)
    let gradingResult = null
    try {
      console.log(`Starting grading for submission ${submission._id}`)
      gradingResult = await gradeSubmission(submission._id.toString())
      console.log(`Grading completed: ${gradingResult.totalScore}/${gradingResult.maxTotalScore}`)
      // Log per-response AI outputs/metrics for observability
      try {
        const s = gradingResult?.submission as any
        const responses = Array.isArray(s?.responses) ? s.responses : []
        console.log(`Grading details for ${responses.length} responses:`)
        responses.forEach((r: any, idx: number) => {
          const aiFeedback = r?.aiFeedback
          const aiInput = r?.aiInput
          const aiMetrics = r?.aiMetrics
          console.log(`-- Q${idx + 1} (${r?.questionId}): score=${r?.score}`)
          if (aiInput) {
            console.log(`   aiInput.model=${aiInput.model} promptChars=${(aiInput.prompt || '').length}`)
          }
          if (aiMetrics) {
            console.log(`   aiMetrics: durationMs=${aiMetrics.durationMs} promptChars=${aiMetrics.promptChars} responseChars=${aiMetrics.responseChars}`)
          }
          if (aiFeedback) {
            console.log(`   aiFeedback: correctness=${aiFeedback.correctness} score=${aiFeedback.score}`)
            if (aiFeedback.insights?.rubricCoverage) {
              const rc = aiFeedback.insights.rubricCoverage
              console.log(`   rubricCoverage: mustIncludeCovered=${rc?.mustIncludeCovered} keywordMatches=${rc?.keywordMatches}`)
            }
          }
        })
      } catch (e) {
        console.log('Failed to log detailed grading outputs:', (e as Error)?.message)
      }
    } catch (error) {
      console.error('Error in grading pipeline:', error)
      // Continue even if grading fails - admin can manually regrade later
    }

    return NextResponse.json({
      message: 'Assessment submitted successfully',
      submission,
      gradingResult,
    })
  } catch (error) {
    const { message, statusCode } = handleError(error)
    return NextResponse.json(
      { error: message },
      { status: statusCode }
    )
  }
}

