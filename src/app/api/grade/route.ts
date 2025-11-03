import { NextRequest, NextResponse } from 'next/server'
import { getToken } from 'next-auth/jwt'
import { gradeSubmission } from '@/lib/gradingService'
import { AppError, handleError } from '@/utils/errorHandler'
import { ROLES } from '@/utils/constants'

export async function POST(request: NextRequest) {
  try {
    const token = await getToken({ req: request, secret: process.env.NEXTAUTH_SECRET })
    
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

    const result = await gradeSubmission(submissionId)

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
