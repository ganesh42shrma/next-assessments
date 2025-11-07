import { NextRequest, NextResponse } from 'next/server'
import { getServerAuthToken } from '@/lib/authToken'
import connectDB from '@/lib/db'
import Submission from '@/models/Submission'
import { AppError, handleError } from '@/utils/errorHandler'
import { getTenantFromRequest } from '@/lib/tenant'
import { withApiLogger, apiLogger } from '@/lib/apiLogger'

async function handlePOST(request: NextRequest) {
  try {
    const token = await getServerAuthToken(request)
    
    if (!token) {
      throw new AppError('Authentication required', 401)
    }

    const body = await request.json()
    const { submissionId, responses, proctoringViolations, violationDetails } = body

    if (!submissionId) {
      throw new AppError('Submission ID is required', 400)
    }

    await connectDB()

    // Get tenant context
    const tenant = await getTenantFromRequest(request)
    if (!tenant) {
      throw new AppError('Invalid organization', 403)
    }

    // Find submission with tenant filter
    const submission = await Submission.findOne({
      _id: submissionId,
      organization: tenant.organizationId,
    })
    if (!submission) {
      throw new AppError('Submission not found', 404)
    }

    // Check if user owns this submission
    if (submission.user.toString() !== token.sub) {
      throw new AppError('Unauthorized', 403)
    }

    // Check if submission is already submitted
    if (submission.submittedAt) {
      throw new AppError('Cannot save progress on submitted assessment', 400)
    }

    // Update responses if provided
    if (responses) {
      submission.responses = submission.responses.map((response: any) => {
        const updatedResponse = responses[response.questionId]
        if (updatedResponse !== undefined) {
          return {
            ...response,
            answer: updatedResponse,
          }
        }
        return response
      })
    }

    // Update proctoring violations if provided
    if (typeof proctoringViolations === 'number') {
      submission.proctoringViolations = proctoringViolations
    }
    
    // Add new violation details if provided
    if (violationDetails && Array.isArray(violationDetails)) {
      submission.violationDetails = violationDetails
    }

    await submission.save()

    apiLogger.info('Assessment progress saved', {
      submissionId,
      userId: token.sub,
      responseCount: responses ? Object.keys(responses).length : 0,
      proctoringViolations: submission.proctoringViolations,
    })

    return NextResponse.json({
      message: 'Progress saved successfully',
      submission,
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
