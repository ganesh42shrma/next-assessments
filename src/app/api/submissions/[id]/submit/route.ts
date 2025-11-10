import { NextRequest, NextResponse } from 'next/server'
import { getServerAuthToken } from '@/lib/authToken'
import connectDB from '@/lib/db'
import Submission from '@/models/Submission'
import Assignment from '@/models/Assignment'
import Question from '@/models/Question'
import { gradeSubmission } from '@/lib/gradingService'
import { AppError, handleError } from '@/utils/errorHandler'
import { getTenantFromRequest, verifyUserOrganization } from '@/lib/tenant'
import { withApiLogger, apiLogger } from '@/lib/apiLogger'

async function handlePOST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const token = await getServerAuthToken(request)
    const { id } = await context.params
    
    if (!token) {
      throw new AppError('Authentication required', 401)
    }

    const body = await request.json().catch(() => ({}))
    const { reason = 'completed', timeRemaining = 0 } = body

    await connectDB()

    // Get tenant context
    const tenant = await getTenantFromRequest(request)
    if (!tenant) {
      throw new AppError('Invalid organization', 403)
    }

    // Find submission with tenant filter
    const submission = await Submission.findOne({
      _id: id,
      organization: tenant.organizationId,
    })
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

    // Get questions to log weights/marks
    const questionIds = submission.responses.map((r: any) => r.questionId)
    const questions = await Question.find({ _id: { $in: questionIds } }).lean()
    const maxTotalScore = submission.maxTotalScore || questions.reduce((sum: number, q: any) => sum + q.maxScore, 0)

    apiLogger.info('📝 Submission submitted - Question weights/marks breakdown', {
      submissionId: submission._id,
      userId: token.sub,
      userEmail: token.email,
      assignmentId: submission.assignment._id,
      assignmentTitle: submission.assignment.title,
      attemptNumber: submission.attemptNumber,
      isRetake: submission.isRetake,
      reason,
      timeRemaining,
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

    // Trigger grading pipeline in background and return immediately
    try {
      apiLogger.debug(`Queueing grading for submission ${submission._id}`)
      // Fire-and-forget background grading (no await)
      ;(async () => {
        try {
          const gradingResult = await gradeSubmission(submission._id.toString())
          apiLogger.info(`Grading completed for submission`, {
            submissionId: submission._id,
            totalScore: gradingResult.totalScore,
            maxTotalScore: gradingResult.maxTotalScore,
          })
        } catch (e) {
          apiLogger.error('Error in background grading pipeline', e, {
            submissionId: submission._id,
          })
        }
      })()
    } catch (error) {
      apiLogger.error('Failed to queue grading', error, {
        submissionId: submission._id,
      })
      // Non-fatal: user submission has been recorded
    }

    // Respond with 202 to indicate processing
    return NextResponse.json(
      {
        message: 'Assessment submitted successfully. Grading will be available shortly.',
        submissionId: submission._id,
        status: 'processing',
        redirectTo: '/user/dashboard',
      },
      { status: 202 }
    )
  } catch (error) {
    const { message, statusCode } = handleError(error)
    return NextResponse.json(
      { error: message },
      { status: statusCode }
    )
  }
}

export const POST = withApiLogger(handlePOST)

