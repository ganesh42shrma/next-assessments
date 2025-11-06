import { NextRequest, NextResponse } from 'next/server'
import { getToken } from 'next-auth/jwt'
import connectDB from '@/lib/db'
import Assignment from '@/models/Assignment'
import Question from '@/models/Question'
import User from '@/models/User'
import { assignmentSchema } from '@/utils/validators'
import { AppError, handleError } from '@/utils/errorHandler'
import { ROLES } from '@/utils/constants'
import { sendInviteEmail } from '@/lib/sesMailer'
import crypto from 'crypto'
import { getTenantFromRequest, addTenantFilter } from '@/lib/tenant'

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

    // Only admin, HR, or superadmin can view assignments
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

    const assignment = await Assignment.findOne(query)
      .populate('questions', 'prompt type maxScore options answerKey rubric language')
      .populate('assignedTo', 'name email')
      .populate('createdBy', 'name email')

    if (!assignment) {
      throw new AppError('Assignment not found', 404)
    }

    return NextResponse.json({ assignment })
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

    // Only admin can update assignments
    if (token.role !== ROLES.ADMIN) {
      throw new AppError('Insufficient permissions', 403)
    }

    const body = await request.json()
    const validatedData = assignmentSchema.partial().parse(body)

    await connectDB()

    // Get tenant context
    const tenant = await getTenantFromRequest(request)
    if (!tenant) {
      throw new AppError('Invalid organization', 403)
    }

    // Find assignment with tenant filter
    const query: any = { _id: id }
    addTenantFilter(query, tenant.organizationId)

    const existing = await Assignment.findOne(query)
    if (!existing) {
      throw new AppError('Assignment not found', 404)
    }

    // Compute added/removed users if assignedTo provided
    const prevAssigned = (existing.assignedTo as any[]).map(u => u.toString())
    const nextAssigned = validatedData.assignedTo ? validatedData.assignedTo : prevAssigned
    const addedUserIds = nextAssigned.filter(u => !prevAssigned.includes(u)).map(u => u.toString())
    const removedUserIds = prevAssigned.filter(u => !nextAssigned.includes(u)).map(u => u.toString())

    // Verify questions exist and belong to organization if being updated
    if (validatedData.questions) {
      const questionQuery: any = { _id: { $in: validatedData.questions } }
      addTenantFilter(questionQuery, tenant.organizationId)
      const questions = await Question.find(questionQuery)
      if (questions.length !== validatedData.questions.length) {
        throw new AppError('One or more questions not found or do not belong to your organization', 400)
      }
    }

    // Verify users exist and belong to organization if being updated
    if (validatedData.assignedTo) {
      const userQuery: any = { _id: { $in: validatedData.assignedTo } }
      addTenantFilter(userQuery, tenant.organizationId)
      const users = await User.find(userQuery)
      if (users.length !== validatedData.assignedTo.length) {
        throw new AppError('One or more users not found or do not belong to your organization', 400)
      }
    }

    const updatedAssignment = await Assignment.findOneAndUpdate(
      query,
      validatedData,
      { new: true, runValidators: true }
    ).populate([
      { path: 'questions', select: 'prompt type maxScore' },
      { path: 'assignedTo', select: 'name email' },
      { path: 'createdBy', select: 'name email' },
    ])

    // Send invites to newly added users
    if (addedUserIds.length > 0) {
      const addedUsers = await User.find({ _id: { $in: addedUserIds } })
      await Promise.allSettled(addedUsers.map(async (user) => {
        try {
          const resetToken = crypto.randomBytes(32).toString('hex')
          // Align invite expiry with assignment expiry (fallback: 7 days)
          const resetExpires = (updatedAssignment as any)?.expiresAt || new Date(Date.now() + 7 * 24 * 3600000)
          user.resetToken = resetToken
          user.resetExpires = resetExpires
          await user.save()

          const exp = (resetExpires as Date).getTime()
          const loginLink = `${process.env.NEXTAUTH_URL}/assessment-preview?assignmentId=${encodeURIComponent(id)}&token=${resetToken}&exp=${exp}`
          await sendInviteEmail(
            user.email,
            user.name,
            updatedAssignment!.title,
            loginLink,
            resetToken
          )
        } catch (e) {
          console.error(`Failed to send invite to ${user.email}`, e)
        }
      }))
    }

    // Revoke invites for removed users by clearing reset tokens
    if (removedUserIds.length > 0) {
      await User.updateMany(
        { _id: { $in: removedUserIds } },
        { $set: { resetToken: undefined, resetExpires: undefined } }
      )
    }

    return NextResponse.json({
      message: 'Assignment updated successfully',
      assignment: updatedAssignment,
      addedUserIds,
      removedUserIds,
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

    // Only admin can delete assignments
    if (token.role !== ROLES.ADMIN) {
      throw new AppError('Insufficient permissions', 403)
    }

    await connectDB()

    // Get tenant context
    const tenant = await getTenantFromRequest(request)
    if (!tenant) {
      throw new AppError('Invalid organization', 403)
    }

    // Find assignment with tenant filter
    const query: any = { _id: id }
    addTenantFilter(query, tenant.organizationId)

    const assignment = await Assignment.findOne(query)
    if (!assignment) {
      throw new AppError('Assignment not found', 404)
    }

    // Delete related submissions first (with tenant filter), then the assignment itself
    const Submission = (await import('@/models/Submission')).default
    const submissionQuery: any = { assignment: id }
    addTenantFilter(submissionQuery, tenant.organizationId)
    await Submission.deleteMany(submissionQuery)
    await Assignment.findOneAndDelete(query)

    return NextResponse.json({
      message: 'Assignment and related submissions deleted successfully',
    })
  } catch (error) {
    const { message, statusCode } = handleError(error)
    return NextResponse.json(
      { error: message },
      { status: statusCode }
    )
  }
}
