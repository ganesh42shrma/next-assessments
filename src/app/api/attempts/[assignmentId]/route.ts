import { NextRequest, NextResponse } from 'next/server'
import { getServerAuthToken } from '@/lib/authToken'
import connectDB from '@/lib/db'
import Assignment from '@/models/Assignment'
import Submission from '@/models/Submission'
import { AppError, handleError } from '@/utils/errorHandler'
import { getTenantFromRequest, addTenantFilter } from '@/lib/tenant'
import { withApiLogger, apiLogger } from '@/lib/apiLogger'

async function handleGET(
  request: NextRequest,
  context: { params: Promise<{ assignmentId: string }> }
) {
  try {
    const token = await getServerAuthToken(request)
    const { assignmentId } = await context.params
    
    if (!token) {
      throw new AppError('Authentication required', 401)
    }

    await connectDB()

    // Get tenant context
    const tenant = await getTenantFromRequest(request)
    if (!tenant) {
      throw new AppError('Invalid organization', 403)
    }

    // Get assignment details with tenant filter
    const assignment = await Assignment.findOne({
      _id: assignmentId,
      organization: tenant.organizationId,
    })
      .populate('questions', 'prompt type maxScore options answerKey rubric language codeConfigs')
      .populate('assignedTo', 'name email')

    if (!assignment) {
      throw new AppError('Assignment not found', 404)
    }

    // Check if user is assigned to this assignment
    const isAssigned = assignment.assignedTo.some((user: any) => user._id.toString() === token?.sub)
    if (!isAssigned) {
      throw new AppError('You are not assigned to this assessment', 403)
    }

    // Check if assignment is active
    if (assignment.status !== 'active') {
      throw new AppError('Assessment is not currently active', 400)
    }

    // Check if assignment has expired
    if (assignment.expiresAt && new Date() > assignment.expiresAt) {
      throw new AppError('Assessment has expired', 400)
    }

    // Get the latest unsubmitted submission (in-progress attempt)
    let submission = await Submission.findOne({
      user: token?.sub,
      assignment: assignmentId,
      submittedAt: null, // Only get unsubmitted attempts
    })
      .sort({ attemptNumber: -1 }) // Get the latest attempt
      .populate('assignment', 'title duration')

    if (!submission) {
      // Check if there's any submitted submission
      const submittedSubmission = await Submission.findOne({
        user: token?.sub,
        assignment: assignmentId,
        submittedAt: { $ne: null },
      })
        .sort({ attemptNumber: -1, createdAt: -1 })
        .lean() as any

      if (submittedSubmission) {
        apiLogger.info('User attempted to restart completed assessment', {
          assignmentId,
          userId: token?.sub,
          submissionId: submittedSubmission._id,
        })

        // User has already submitted - return info so frontend can redirect to results
        return NextResponse.json(
          {
            error: 'You have already completed this assessment. Please contact your administrator to request a retake.',
            submissionId: submittedSubmission._id,
            status: 'completed',
          },
          { status: 409 }
        )
      }

      // No existing submission - create first attempt
      const maxTotalScore = assignment.questions.reduce((sum: number, q: any) => sum + q.maxScore, 0)
      
      submission = new Submission({
        user: token?.sub,
        assignment: assignmentId,
        organization: tenant.organizationId,
        attemptNumber: 1,
        isRetake: false,
        responses: assignment.questions.map((question: any) => ({
          questionId: question._id,
          answer: '',
          score: 0,
        })),
        totalScore: 0,
        maxTotalScore,
        feedbackGenerated: false,
        startedAt: new Date(),
      })

      await submission.save()
      
      apiLogger.info('New submission created for user (first attempt)', {
        submissionId: submission._id,
        assignmentId,
        userId: token?.sub,
        attemptNumber: 1,
        maxTotalScore: submission.maxTotalScore,
      })
    } else {
      apiLogger.debug('Retrieved existing in-progress submission', {
        submissionId: submission._id,
        assignmentId,
        userId: token?.sub,
        attemptNumber: submission.attemptNumber,
        isRetake: submission.isRetake,
      })
    }

    return NextResponse.json({
      submission,
      assignment,
    })
  } catch (error) {
    const { message, statusCode } = handleError(error)
    return NextResponse.json(
      { error: message },
      { status: statusCode }
    )
  }
}

export const GET = withApiLogger(handleGET)
