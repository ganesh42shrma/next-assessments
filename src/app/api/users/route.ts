import { NextRequest, NextResponse } from 'next/server'
import { getServerAuthToken } from '@/lib/authToken'
import connectDB from '@/lib/db'
import User from '@/models/User'
import Submission from '@/models/Submission'
import Assignment from '@/models/Assignment'
import { AppError, handleError } from '@/utils/errorHandler'
import { ROLES } from '@/utils/constants'
import { getTenantFromRequest, addTenantFilter, verifyUserOrganization } from '@/lib/tenant'
import { withApiLogger, apiLogger } from '@/lib/apiLogger'

async function handleGET(request: NextRequest) {
  try {
    const token = await getServerAuthToken(request)
    
    if (!token) {
      throw new AppError('Authentication required', 401)
    }

    // Only admin, HR, or superadmin can view users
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

    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id')
    const role = searchParams.get('role')
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '100')

    const query: any = {}
    
    // Apply tenant filter (superadmin can see all)
    if (token.role !== ROLES.SUPERADMIN) {
      if (!tenant) {
        throw new AppError('Invalid organization', 403)
      }
      addTenantFilter(query, tenant.organizationId)
    }

    if (id) {
      const user = await User.findOne({ _id: id, ...query })
        .select('-password -resetToken -resetExpires')
        .lean()
      if (!user) {
        throw new AppError('User not found', 404)
      }
      return NextResponse.json({ user })
    }
    if (role) {
      query.role = role
    }

    const users = await User.find(query)
      .select('-password -resetToken -resetExpires')
      .sort({ name: 1 })
      .skip((page - 1) * limit)
      .limit(limit)

    const total = await User.countDocuments(query)

    return NextResponse.json({
      users,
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

async function handleDELETE(request: NextRequest) {
  try {
    const token = await getServerAuthToken(request)

    if (!token) {
      throw new AppError('Authentication required', 401)
    }

    // Only admin and HR can delete users
    if (token.role !== ROLES.ADMIN && token.role !== ROLES.HR) {
      throw new AppError('Insufficient permissions', 403)
    }

    await connectDB()

    // Get tenant context
    const tenant = await getTenantFromRequest(request)
    if (!tenant) {
      throw new AppError('Invalid organization', 403)
    }

    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id')

    if (!id) {
      throw new AppError('User id is required', 400)
    }

    // Verify user belongs to the organization
    const user = await User.findOne({ 
      _id: id,
      organization: tenant.organizationId,
    })
    if (!user) {
      throw new AppError('User not found', 404)
    }

    // For safety: allow deleting only candidate users
    if (user.role !== ROLES.USER) {
      throw new AppError('Only candidate users can be deleted', 400)
    }

    // Remove user-related data
    const deletedSubmissions = await Submission.deleteMany({ user: id })
    const updatedAssignments = await Assignment.updateMany({ assignedTo: id }, { $pull: { assignedTo: id } })

    await user.deleteOne()

    apiLogger.info('User deleted successfully', {
      userId: id,
      userRole: user.role,
      deletedSubmissionsCount: deletedSubmissions.deletedCount,
      updatedAssignmentsCount: updatedAssignments.modifiedCount,
      organizationId: tenant.organizationId,
    })

    return NextResponse.json({ message: 'User deleted successfully' })
  } catch (error) {
    const { message, statusCode } = handleError(error)
    return NextResponse.json(
      { error: message },
      { status: statusCode }
    )
  }
}

export const GET = withApiLogger(handleGET)
export const DELETE = withApiLogger(handleDELETE)
