import { NextRequest, NextResponse } from 'next/server'
import { getServerAuthToken } from '@/lib/authToken'
import connectDB from '@/lib/db'
import Organization from '@/models/Organization'
import User from '@/models/User'
import { AppError, handleError } from '@/utils/errorHandler'
import { ROLES } from '@/utils/constants'
import { withApiLogger, apiLogger } from '@/lib/apiLogger'

/**
 * GET /api/organizations
 * Get current user's organization
 */
async function handleGET(request: NextRequest) {
  try {
    const token = await getServerAuthToken(request)
    
    if (!token || !token.organizationId) {
      throw new AppError('Authentication required', 401)
    }

    await connectDB()

    const organization = await Organization.findById(token.organizationId)
      .populate('owner', 'name email')
      .lean()

    if (!organization) {
      throw new AppError('Organization not found', 404)
    }

    return NextResponse.json({ organization })
  } catch (error) {
    const { message, statusCode } = handleError(error)
    return NextResponse.json(
      { error: message },
      { status: statusCode }
    )
  }
}

/**
 * POST /api/organizations
 * Create a new organization (admin only)
 */
async function handlePOST(request: NextRequest) {
  try {
    const token = await getServerAuthToken(request)
    
    if (!token) {
      throw new AppError('Authentication required', 401)
    }

    // Only superadmin can create organizations via this endpoint
    // Regular admins should use /api/superadmin/organizations
    if (token.role !== ROLES.SUPERADMIN) {
      throw new AppError('Super admin access required', 403)
    }

    const body = await request.json()
    const { name, slug, domain } = body

    if (!name || !slug) {
      throw new AppError('Name and slug are required', 400)
    }

    await connectDB()

    // Check if slug already exists
    const existing = await Organization.findOne({ slug })
    if (existing) {
      throw new AppError('Organization slug already exists', 400)
    }

    // Create organization
    const organization = new Organization({
      name,
      slug,
      domain: domain || null,
      owner: token.sub,
      members: [token.sub],
      isActive: true,
    })

    await organization.save()

    // Update user's organization
    await User.findByIdAndUpdate(token.sub, {
      organization: organization._id,
      $addToSet: { organizations: organization._id },
    })

    apiLogger.info('Organization created successfully', {
      organizationId: organization._id,
      name: organization.name,
      slug: organization.slug,
      ownerId: token.sub,
    })

    return NextResponse.json(
      { 
        message: 'Organization created successfully',
        organization 
      },
      { status: 201 }
    )
  } catch (error) {
    const { message, statusCode } = handleError(error)
    return NextResponse.json(
      { error: message },
      { status: statusCode }
    )
  }
}

export const GET = withApiLogger(handleGET)
export const POST = withApiLogger(handlePOST)

