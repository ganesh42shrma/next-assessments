import { NextRequest, NextResponse } from 'next/server'
import { getToken } from 'next-auth/jwt'
import connectDB from '@/lib/db'
import Submission from '@/models/Submission'
import { sendResultsEmail } from '@/lib/sesMailer'
import { AppError, handleError } from '@/utils/errorHandler'
import { ROLES } from '@/utils/constants'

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
