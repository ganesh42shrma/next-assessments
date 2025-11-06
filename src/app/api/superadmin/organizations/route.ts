import { NextRequest, NextResponse } from 'next/server'
import { getToken } from 'next-auth/jwt'
import connectDB from '@/lib/db'
import Organization from '@/models/Organization'
import User from '@/models/User'
import { AppError, handleError } from '@/utils/errorHandler'
import { ROLES } from '@/utils/constants'

/**
 * GET /api/superadmin/organizations
 * List all organizations (superadmin only)
 */
export async function GET(request: NextRequest) {
  try {
    const token = await getToken({ req: request, secret: process.env.NEXTAUTH_SECRET })
    
    if (!token || token.role !== ROLES.SUPERADMIN) {
      throw new AppError('Super admin access required', 403)
    }

    await connectDB()

    const { searchParams } = new URL(request.url)
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '10')
    const search = searchParams.get('search')

    const query: any = {}
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { slug: { $regex: search, $options: 'i' } },
      ]
    }

    const organizations = await Organization.find(query)
      .populate('owner', 'name email')
      .select('-members') // Don't populate all members for list view
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean()

    const total = await Organization.countDocuments(query)

    // Get member counts
    const orgIds = organizations.map(org => (org as any)._id)
    const memberCounts = await User.aggregate([
      { $match: { organization: { $in: orgIds } } },
      { $group: { _id: '$organization', count: { $sum: 1 } } },
    ])

    const memberCountMap = new Map(
      memberCounts.map(item => [item._id.toString(), item.count])
    )

    const organizationsWithCounts = organizations.map(org => ({
      ...org,
      memberCount: memberCountMap.get(String((org as any)._id)) || 0,
    }))

    return NextResponse.json({
      organizations: organizationsWithCounts,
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
 * POST /api/superadmin/organizations
 * Create a new organization (superadmin only)
 */
export async function POST(request: NextRequest) {
  try {
    const token = await getToken({ req: request, secret: process.env.NEXTAUTH_SECRET })
    
    if (!token || token.role !== ROLES.SUPERADMIN) {
      throw new AppError('Super admin access required', 403)
    }

    const body = await request.json()
    const { name, slug, domain, ownerEmail } = body

    if (!name || !slug) {
      throw new AppError('Name and slug are required', 400)
    }

    await connectDB()

    // Check if slug already exists
    const existing = await Organization.findOne({ slug })
    if (existing) {
      throw new AppError('Organization slug already exists', 400)
    }

    // Find or create owner
    let owner
    if (ownerEmail) {
      owner = await User.findOne({ email: ownerEmail })
      if (!owner) {
        throw new AppError('Owner user not found', 404)
      }
      if (owner.role !== ROLES.ADMIN) {
        throw new AppError('Owner must be an admin', 400)
      }
    } else {
      throw new AppError('Owner email is required', 400)
    }

    // Create organization
    const organization = new Organization({
      name,
      slug,
      domain: domain || null,
      owner: owner._id,
      members: [owner._id],
      isActive: true,
    })

    await organization.save()

    // Update owner's organization
    await User.findByIdAndUpdate(owner._id, {
      organization: organization._id,
      $addToSet: { organizations: organization._id },
    })

    await organization.populate('owner', 'name email')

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

