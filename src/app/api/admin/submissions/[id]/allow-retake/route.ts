import { NextRequest, NextResponse } from 'next/server'
import { getServerAuthToken } from '@/lib/authToken'
import connectDB from '@/lib/db'
import Submission from '@/models/Submission'
import { AppError, handleError } from '@/utils/errorHandler'
import { ROLES } from '@/utils/constants'
import { getTenantFromRequest, addTenantFilter } from '@/lib/tenant'
import { withApiLogger, apiLogger } from '@/lib/apiLogger'

/**
 * POST /api/admin/submissions/[id]/allow-retake
 * Allow a user to retake an assessment (admin/HR only)
 */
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

    // Only admin and HR can allow retakes
    if (token.role !== ROLES.ADMIN && token.role !== ROLES.HR) {
      throw new AppError('Insufficient permissions', 403)
    }

    await connectDB()

    // Get tenant context
    const tenant = await getTenantFromRequest(request)
    if (!tenant) {
      throw new AppError('Invalid organization', 403)
    }

    // Find the submission
    const submission = await Submission.findOne({
      _id: id,
      organization: tenant.organizationId,
    })
      .populate('user', 'name email')
      .populate('assignment', 'title')

    if (!submission) {
      throw new AppError('Submission not found', 404)
    }

    // Check if submission is already submitted
    if (!submission.submittedAt) {
      throw new AppError('Cannot allow retake for unsubmitted assessment', 400)
    }

    // Get the highest attempt number for this user-assignment pair
    const maxAttempt = await Submission.findOne({
      user: submission.user._id,
      assignment: submission.assignment._id,
      organization: tenant.organizationId,
    })
      .sort({ attemptNumber: -1 })
      .select('attemptNumber')
      .lean() as { attemptNumber?: number } | null

    const nextAttemptNumber = ((maxAttempt as any)?.attemptNumber || 0) + 1

    // Create a new submission for the retake
    const retakeSubmission = new Submission({
      user: submission.user._id,
      assignment: submission.assignment._id,
      organization: tenant.organizationId,
      attemptNumber: nextAttemptNumber,
      isRetake: true,
      retakeAllowedBy: token.sub,
      retakeAllowedAt: new Date(),
      responses: submission.responses.map((response: any) => ({
        questionId: response.questionId,
        answer: '',
        score: 0,
      })),
      totalScore: 0,
      maxTotalScore: submission.maxTotalScore,
      feedbackGenerated: false,
      startedAt: new Date(),
    })

    await retakeSubmission.save()

    apiLogger.info('Retake allowed for user', {
      originalSubmissionId: id,
      retakeSubmissionId: retakeSubmission._id,
      userId: submission.user._id,
      assignmentId: submission.assignment._id,
      attemptNumber: nextAttemptNumber,
      allowedBy: token.sub,
    })

    return NextResponse.json({
      message: 'Retake allowed successfully',
      retakeSubmission: {
        _id: retakeSubmission._id,
        attemptNumber: retakeSubmission.attemptNumber,
        startedAt: retakeSubmission.startedAt,
      },
    })
  } catch (error) {
    const { message, statusCode } = handleError(error)
    return NextResponse.json(
      { error: message },
      { status: statusCode }
    )
  }
}

export const POST = withApiLogger(handlePOST)

