import { NextRequest, NextResponse } from 'next/server'
import { getServerAuthToken } from '@/lib/authToken'
import connectDB from '@/lib/db'
import Organization from '@/models/Organization'
import User from '@/models/User'
import { AppError, handleError } from '@/utils/errorHandler'
import { ROLES } from '@/utils/constants'
import { withApiLogger, apiLogger } from '@/lib/apiLogger'

/**
 * GET /api/superadmin/organizations/[id]
 * Get organization details (superadmin only)
 */
async function handleGET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const token = await getServerAuthToken(request)
    
    if (!token || token.role !== ROLES.SUPERADMIN) {
      throw new AppError('Super admin access required', 403)
    }

    const { id } = await params
    await connectDB()

    const organization = await Organization.findById(id)
      .populate('owner', 'name email')
      .populate('members', 'name email role')
      .lean()

    if (!organization) {
      throw new AppError('Organization not found', 404)
    }

    // Get member count
    const memberCount = await User.countDocuments({ organization: id })

    return NextResponse.json({
      organization: {
        ...organization,
        memberCount,
      },
    })
  } catch (error) {
    const { message, statusCode } = handleError(error)
    return NextResponse.json(
      { error: message },
      { status: statusCode }
    )
  }
}

/**
 * PATCH /api/superadmin/organizations/[id]
 * Update organization (superadmin only)
 */
async function handlePATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const token = await getServerAuthToken(request)
    
    if (!token || token.role !== ROLES.SUPERADMIN) {
      throw new AppError('Super admin access required', 403)
    }

    const { id } = await params
    const body = await request.json()
    await connectDB()

    const organization = await Organization.findById(id)
    if (!organization) {
      throw new AppError('Organization not found', 404)
    }

    // Update allowed fields
    if (body.name !== undefined) organization.name = body.name
    if (body.domain !== undefined) organization.domain = body.domain
    if (body.isActive !== undefined) organization.isActive = body.isActive
    if (body.settings !== undefined) organization.settings = { ...organization.settings, ...body.settings }
    if (body.subscription !== undefined) organization.subscription = { ...organization.subscription, ...body.subscription }

    await organization.save()
    await organization.populate('owner', 'name email')

    return NextResponse.json({
      message: 'Organization updated successfully',
      organization,
    })
  } catch (error) {
    const { message, statusCode } = handleError(error)
    return NextResponse.json(
      { error: message },
      { status: statusCode }
    )
  }
}

/**
 * DELETE /api/superadmin/organizations/[id]
 * Delete organization (superadmin only)
 */
async function handleDELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const token = await getServerAuthToken(request)
    
    if (!token || token.role !== ROLES.SUPERADMIN) {
      throw new AppError('Super admin access required', 403)
    }

    const { id } = await params
    await connectDB()

    const organization = await Organization.findById(id)
    if (!organization) {
      throw new AppError('Organization not found', 404)
    }

    // Check if organization has users
    const userCount = await User.countDocuments({ organization: id })
    if (userCount > 0) {
      throw new AppError('Cannot delete organization with existing users. Please reassign users first.', 400)
    }

    await Organization.findByIdAndDelete(id)

    apiLogger.info('Superadmin deleted organization', {
      organizationId: id,
      name: organization.name,
      deletedBy: token.sub,
    })

    return NextResponse.json({
      message: 'Organization deleted successfully',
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

