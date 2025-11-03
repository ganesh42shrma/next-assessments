import { NextRequest, NextResponse } from 'next/server'
import { getToken } from 'next-auth/jwt'
import connectDB from '@/lib/db'
import Submission from '@/models/Submission'
import { AppError, handleError } from '@/utils/errorHandler'

export async function POST(request: NextRequest) {
  try {
    const token = await getToken({ req: request, secret: process.env.NEXTAUTH_SECRET })
    
    if (!token) {
      throw new AppError('Authentication required', 401)
    }

    const body = await request.json()
    const { submissionId, responses } = body

    if (!submissionId || !responses) {
      throw new AppError('Submission ID and responses are required', 400)
    }

    await connectDB()

    const submission = await Submission.findById(submissionId)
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

    // Update responses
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

    await submission.save()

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
