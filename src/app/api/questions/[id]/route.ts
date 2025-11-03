import { NextRequest, NextResponse } from 'next/server'
import { getToken } from 'next-auth/jwt'
import connectDB from '@/lib/db'
import Question from '@/models/Question'
import { questionSchema } from '@/utils/validators'
import { AppError, handleError } from '@/utils/errorHandler'
import { ROLES } from '@/utils/constants'

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const token = await getToken({ req: request, secret: process.env.NEXTAUTH_SECRET })
    const { id } = await context.params
    
    if (!token) {
      throw new AppError('Authentication required', 401)
    }

    // Only admin and HR can view questions
    if (token.role !== ROLES.ADMIN && token.role !== ROLES.HR) {
      throw new AppError('Insufficient permissions', 403)
    }

    await connectDB()

    const question = await Question.findById(id)
      .populate('createdBy', 'name email')

    if (!question) {
      throw new AppError('Question not found', 404)
    }

    return NextResponse.json({ question })
  } catch (error) {
    const { message, statusCode } = handleError(error)
    return NextResponse.json(
      { error: message },
      { status: statusCode }
    )
  }
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const token = await getToken({ req: request, secret: process.env.NEXTAUTH_SECRET })
    const { id } = await context.params
    
    if (!token) {
      throw new AppError('Authentication required', 401)
    }

    // Only admin can update questions
    if (token.role !== ROLES.ADMIN) {
      throw new AppError('Insufficient permissions', 403)
    }

    const body = await request.json()
    const validatedData = questionSchema.partial().parse(body)

    await connectDB()

    const question = await Question.findById(id)
    if (!question) {
      throw new AppError('Question not found', 404)
    }

    // Increment rubric version if rubric is being updated
    const updateData: any = { ...validatedData }
    if (validatedData.rubric) {
      updateData.rubricVersion = question.rubricVersion + 1
    }

    const updatedQuestion = await Question.findByIdAndUpdate(
      id,
      updateData,
      { new: true, runValidators: true }
    ).populate('createdBy', 'name email')

    return NextResponse.json({
      message: 'Question updated successfully',
      question: updatedQuestion,
    })
  } catch (error) {
    const { message, statusCode } = handleError(error)
    return NextResponse.json(
      { error: message },
      { status: statusCode }
    )
  }
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const token = await getToken({ req: request, secret: process.env.NEXTAUTH_SECRET })
    const { id } = await context.params
    
    if (!token) {
      throw new AppError('Authentication required', 401)
    }

    // Only admin can delete questions
    if (token.role !== ROLES.ADMIN) {
      throw new AppError('Insufficient permissions', 403)
    }

    await connectDB()

    const question = await Question.findById(id)
    if (!question) {
      throw new AppError('Question not found', 404)
    }

    // Check if question is used in any assignments
    const Assignment = (await import('@/models/Assignment')).default
    const assignmentCount = await Assignment.countDocuments({
      questions: id,
    })

    if (assignmentCount > 0) {
      throw new AppError(
        'Cannot delete question that is used in assignments',
        400
      )
    }

    await Question.findByIdAndDelete(id)

    return NextResponse.json({
      message: 'Question deleted successfully',
    })
  } catch (error) {
    const { message, statusCode } = handleError(error)
    return NextResponse.json(
      { error: message },
      { status: statusCode }
    )
  }
}
