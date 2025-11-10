import { NextRequest, NextResponse } from 'next/server'
import { getServerAuthToken } from '@/lib/authToken'
import connectDB from '@/lib/db'
import Submission from '@/models/Submission'
import { AppError, handleError } from '@/utils/errorHandler'
import { ROLES } from '@/utils/constants'
import { getTenantFromRequest } from '@/lib/tenant'
import { withApiLogger } from '@/lib/apiLogger'
import { logInfo } from '@/lib/logging'

async function handlePATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const token = await getServerAuthToken(request)
    if (!token) {
      throw new AppError('Authentication required', 401)
    }

    // Only admins and HR can publish/unpublish results
    if (token.role !== ROLES.ADMIN && token.role !== ROLES.HR && token.role !== ROLES.SUPERADMIN) {
      throw new AppError('Unauthorized: Only admins and HR can publish results', 403)
    }

    await connectDB()

    const tenant = await getTenantFromRequest(request)
    if (!tenant && token.role !== ROLES.SUPERADMIN) {
      throw new AppError('Invalid organization', 403)
    }

    const { id } = await context.params
    const body = await request.json()
    const { published } = body

    if (typeof published !== 'boolean') {
      throw new AppError('Published field must be a boolean', 400)
    }

    // Build query
    const query: any = { _id: id }
    if (token.role !== ROLES.SUPERADMIN && tenant) {
      query.organization = tenant.organizationId
    }

    // Find submission
    const submission = await Submission.findOne(query)

    if (!submission) {
      throw new AppError('Submission not found', 404)
    }

    // Verify organization access for non-superadmin
    if (token.role !== ROLES.SUPERADMIN && tenant) {
      const User = await import('@/models/User').then(m => m.default)
      const submissionUser = await User.findById(submission.user)
      if (!submissionUser || submissionUser.organization?.toString() !== tenant.organizationId) {
        throw new AppError('Unauthorized', 403)
      }
    }

    // Update publication status
    submission.resultsPublished = published
    if (published) {
      submission.resultsPublishedAt = new Date()
      submission.resultsPublishedBy = token.sub as any
    } else {
      // Set to null to properly clear the fields
      submission.resultsPublishedAt = null as any
      submission.resultsPublishedBy = null as any
    }

    await submission.save()

    // Reload from DB to ensure we have the latest data
    const savedSubmission = await Submission.findById(submission._id).lean() as any
    
    // Log for debugging
    logInfo('Publish API - Saved submission', {
      submissionId: savedSubmission?._id?.toString(),
      resultsPublished: savedSubmission?.resultsPublished,
      resultsPublishedAt: savedSubmission?.resultsPublishedAt,
      requestedPublished: published,
    })
    
    return NextResponse.json({
      success: true,
      message: published ? 'Results published successfully' : 'Results unpublished successfully',
      submission: {
        _id: savedSubmission?._id?.toString(),
        resultsPublished: savedSubmission?.resultsPublished ?? false,
        resultsPublishedAt: savedSubmission?.resultsPublishedAt || null,
      },
    })
  } catch (error) {
    const { message, statusCode } = handleError(error)
    return NextResponse.json({ error: message }, { status: statusCode })
  }
}

export const PATCH = withApiLogger(handlePATCH)

