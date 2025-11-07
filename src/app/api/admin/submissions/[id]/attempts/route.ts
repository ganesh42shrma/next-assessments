import { NextRequest, NextResponse } from 'next/server'
import { getServerAuthToken } from '@/lib/authToken'
import connectDB from '@/lib/db'
import Submission from '@/models/Submission'
import { AppError, handleError } from '@/utils/errorHandler'
import { ROLES } from '@/utils/constants'
import { getTenantFromRequest, addTenantFilter } from '@/lib/tenant'
import { withApiLogger } from '@/lib/apiLogger'

/**
 * GET /api/admin/submissions/[id]/attempts
 * Get all attempts for a specific submission (user-assignment pair)
 */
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

    // Only admin and HR can view all attempts
    if (token.role !== ROLES.ADMIN && token.role !== ROLES.HR) {
      throw new AppError('Insufficient permissions', 403)
    }

    await connectDB()

    // Get tenant context
    const tenant = await getTenantFromRequest(request)
    if (!tenant) {
      throw new AppError('Invalid organization', 403)
    }

    // Find the submission to get user and assignment
    const submission = await Submission.findOne({
      _id: id,
      organization: tenant.organizationId,
    })
      .select('user assignment')
      .lean() as { user: any; assignment: any } | null

    if (!submission) {
      throw new AppError('Submission not found', 404)
    }

    // Get all attempts for this user-assignment pair
    const attempts = await Submission.find({
      user: submission.user,
      assignment: submission.assignment,
      organization: tenant.organizationId,
    })
      .populate('user', 'name email')
      .populate('assignment', 'title')
      .populate('retakeAllowedBy', 'name email')
      .sort({ attemptNumber: 1 }) // Sort by attempt number ascending
      .select('-responses') // Exclude responses for list view
      .lean()

    return NextResponse.json({
      attempts,
      totalAttempts: attempts.length,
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

