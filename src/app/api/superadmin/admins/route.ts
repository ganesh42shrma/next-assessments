import { NextRequest, NextResponse } from 'next/server'
import { getServerAuthToken } from '@/lib/authToken'
import connectDB from '@/lib/db'
import User from '@/models/User'
import Organization from '@/models/Organization'
import { AppError, handleError } from '@/utils/errorHandler'
import { ROLES } from '@/utils/constants'
import { userSchema } from '@/utils/validators'
import { withApiLogger, apiLogger } from '@/lib/apiLogger'

/**
 * GET /api/superadmin/admins
 * List all admins across all organizations (superadmin only)
 */
async function handleGET(request: NextRequest) {
  try {
    const token = await getServerAuthToken(request)
    
    if (!token || token.role !== ROLES.SUPERADMIN) {
      throw new AppError('Super admin access required', 403)
    }

    await connectDB()

    const { searchParams } = new URL(request.url)
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '10')
    const organizationId = searchParams.get('organizationId')
    const search = searchParams.get('search')

    const query: any = { role: ROLES.ADMIN }
    
    if (organizationId) {
      query.organization = organizationId
    }

    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
      ]
    }

    const admins = await User.find(query)
      .populate('organization', 'name slug')
      .select('-password')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean()

    const total = await User.countDocuments(query)

    return NextResponse.json({
      admins,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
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
 * POST /api/superadmin/admins
 * Create a new admin for an organization (superadmin only)
 */
async function handlePOST(request: NextRequest) {
  try {
    const token = await getServerAuthToken(request)
    
    if (!token || token.role !== ROLES.SUPERADMIN) {
      throw new AppError('Super admin access required', 403)
    }

    const body = await request.json()
    const { organizationId, ...userData } = body

    if (!organizationId) {
      throw new AppError('Organization ID is required', 400)
    }

    await connectDB()

    // Verify organization exists
    const organization = await Organization.findById(organizationId)
    if (!organization) {
      throw new AppError('Organization not found', 404)
    }

    // Validate user data
    const validatedData = userSchema.parse({
      ...userData,
      role: ROLES.ADMIN, // Force admin role
    })

    // Check if user already exists in this organization
    const existingUser = await User.findOne({
      email: validatedData.email,
      organization: organizationId,
    })

    if (existingUser) {
      throw new AppError('User with this email already exists in this organization', 400)
    }

    // Create admin user
    const admin = new User({
      ...validatedData,
      role: ROLES.ADMIN,
      organization: organizationId,
      emailVerified: true, // Auto-verify for superadmin-created admins
    })

    await admin.save()

    // Add to organization members
    await Organization.findByIdAndUpdate(organizationId, {
      $addToSet: { members: admin._id },
    })

    await admin.populate('organization', 'name slug')
    const { password, ...adminWithoutPassword } = admin.toObject()

    apiLogger.info('Superadmin created admin', {
      adminId: admin._id,
      email: admin.email,
      organizationId,
      createdBy: token.sub,
    })

    return NextResponse.json(
      { 
        message: 'Admin created successfully',
        admin: adminWithoutPassword 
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

