import { NextRequest, NextResponse } from 'next/server'
import { getServerAuthToken } from '@/lib/authToken'
import connectDB from '@/lib/db'
import Question from '@/models/Question'
import { questionSchema } from '@/utils/validators'
import { AppError, handleError } from '@/utils/errorHandler'
import { ROLES } from '@/utils/constants'
import { getTenantFromRequest, addTenantFilter } from '@/lib/tenant'
import { withApiLogger, apiLogger } from '@/lib/apiLogger'

async function handleGET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const token = await getServerAuthToken(request)
    const { id } = await context.params
    
    if (!token) {
      throw new AppError('Authentication required', 401)
    }

    // Only admin, HR, or superadmin can view questions
    if (
      token.role !== ROLES.ADMIN &&
      token.role !== ROLES.HR &&
      token.role !== ROLES.SUPERADMIN
    ) {
      throw new AppError('Insufficient permissions', 403)
    }

    await connectDB()

    // Get tenant context (superadmin returns null)
    const tenant = await getTenantFromRequest(request)

    // Build query with tenant filter
    const query: any = { _id: id }
    if (token.role !== ROLES.SUPERADMIN && tenant) {
      addTenantFilter(query, tenant.organizationId)
    }

    const question = await Question.findOne(query)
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

async function handlePATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const token = await getServerAuthToken(request)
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

    // Get tenant context
    const tenant = await getTenantFromRequest(request)
    if (!tenant) {
      throw new AppError('Invalid organization', 403)
    }

    // Find question with tenant filter
    const query: any = { _id: id }
    addTenantFilter(query, tenant.organizationId)

    const question = await Question.findOne(query)
    if (!question) {
      throw new AppError('Question not found', 404)
    }

    // Increment rubric version if rubric is being updated
    const updateData: any = { ...validatedData }
    if (validatedData.rubric) {
      updateData.rubricVersion = question.rubricVersion + 1
    }

    const updatedQuestion = await Question.findOneAndUpdate(
      query,
      updateData,
      { new: true, runValidators: true }
    ).populate('createdBy', 'name email')

    apiLogger.info('Question updated successfully', {
      questionId: id,
      rubricUpdated: !!validatedData.rubric,
      newRubricVersion: updatedQuestion?.rubricVersion,
      organizationId: tenant.organizationId,
    })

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

async function handleDELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const token = await getServerAuthToken(request)
    const { id } = await context.params
    
    if (!token) {
      throw new AppError('Authentication required', 401)
    }

    // Only admin can delete questions
    if (token.role !== ROLES.ADMIN) {
      throw new AppError('Insufficient permissions', 403)
    }

    await connectDB()

    // Get tenant context
    const tenant = await getTenantFromRequest(request)
    if (!tenant) {
      throw new AppError('Invalid organization', 403)
    }

    // Find question with tenant filter
    const query: any = { _id: id }
    addTenantFilter(query, tenant.organizationId)

    const question = await Question.findOne(query)
    if (!question) {
      throw new AppError('Question not found', 404)
    }

    // Check if question is used in any assignments (within the same organization)
    const Assignment = (await import('@/models/Assignment')).default
    const assignmentQuery: any = { questions: id }
    addTenantFilter(assignmentQuery, tenant.organizationId)
    const assignmentCount = await Assignment.countDocuments(assignmentQuery)

    if (assignmentCount > 0) {
      throw new AppError(
        'Cannot delete question that is used in assignments',
        400
      )
    }

    await Question.findOneAndDelete(query)

    apiLogger.info('Question deleted successfully', {
      questionId: id,
      organizationId: tenant.organizationId,
    })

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

export const GET = withApiLogger(handleGET)
export const PATCH = withApiLogger(handlePATCH)
export const DELETE = withApiLogger(handleDELETE)
