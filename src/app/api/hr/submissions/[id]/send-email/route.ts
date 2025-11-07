import { NextRequest, NextResponse } from 'next/server'
import { getServerAuthToken } from '@/lib/authToken'
import connectDB from '@/lib/db'
import Submission from '@/models/Submission'
import { sendResultsEmail } from '@/lib/sesMailer'
import { AppError, handleError } from '@/utils/errorHandler'
import { ROLES } from '@/utils/constants'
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

    // Only admin and HR can send emails
    if (token.role !== ROLES.ADMIN && token.role !== ROLES.HR) {
      throw new AppError('Insufficient permissions', 403)
    }

    await connectDB()

    const submission = await Submission.findById(id)
      .populate('user', 'name email')
      .populate('assignment', 'title')

    if (!submission) {
      throw new AppError('Submission not found', 404)
    }

    if (!submission.submittedAt) {
      throw new AppError('Cannot send results for unsubmitted assessment', 400)
    }

    // Send results email
    await sendResultsEmail(
      submission.user.email,
      submission.user.name,
      submission.assignment.title,
      submission.totalScore,
      submission.maxTotalScore
    )

    apiLogger.info('Results email sent successfully', {
      submissionId: id,
      userEmail: submission.user.email,
      assignmentTitle: submission.assignment.title,
      score: submission.totalScore,
      maxScore: submission.maxTotalScore,
    })

    return NextResponse.json({
      message: 'Results email sent successfully',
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
