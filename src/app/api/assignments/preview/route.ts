import { NextRequest, NextResponse } from 'next/server'
import connectDB from '@/lib/db'
import Assignment from '@/models/Assignment'
import { handleError, AppError } from '@/utils/errorHandler'
import { withApiLogger } from '@/lib/apiLogger'

async function handleGET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const assignmentId = searchParams.get('assignmentId')

    if (!assignmentId) {
      throw new AppError('assignmentId is required', 400)
    }

    await connectDB()

    const assignment = await Assignment.findById(assignmentId)
      .select('title description duration status questions expiresAt')

    if (!assignment) {
      throw new AppError('Assignment not found', 404)
    }

    if (assignment.status !== 'active') {
      throw new AppError('Assignment is not available', 403)
    }

    if (assignment.expiresAt && assignment.expiresAt < new Date()) {
      throw new AppError('Assignment has expired', 410)
    }

    return NextResponse.json({
      assignment: {
        _id: assignment._id,
        title: assignment.title,
        description: assignment.description,
        duration: assignment.duration,
        questionCount: assignment.questions.length,
      },
    })
  } catch (error) {
    const { message, statusCode } = handleError(error)
    return NextResponse.json({ error: message }, { status: statusCode })
  }
}

export const GET = withApiLogger(handleGET)

