import { NextRequest, NextResponse } from 'next/server'
import { getServerAuthToken } from '@/lib/authToken'
import { gradeSubmission } from '@/lib/gradingService'
import { AppError, handleError } from '@/utils/errorHandler'
import { ROLES } from '@/utils/constants'
import { withApiLogger, apiLogger } from '@/lib/apiLogger'

async function handlePOST(request: NextRequest) {
  try {
    const token = await getServerAuthToken(request)
    
    if (!token) {
      throw new AppError('Authentication required', 401)
    }

    // Only admin and HR can trigger manual grading
    if (token.role !== ROLES.ADMIN && token.role !== ROLES.HR) {
      throw new AppError('Insufficient permissions', 403)
    }

    const body = await request.json()
    const { submissionId } = body

    if (!submissionId) {
      throw new AppError('Submission ID is required', 400)
    }

    apiLogger.info('Starting manual grading', {
      submissionId,
      triggeredBy: token.sub,
      userRole: token.role,
    })

    const result = await gradeSubmission(submissionId)

    apiLogger.info('Manual grading completed', {
      submissionId,
      totalScore: result.totalScore,
      maxTotalScore: result.maxTotalScore,
      percentage: result.percentage,
    })

    return NextResponse.json({
      message: 'Grading completed successfully',
      result,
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
