import { Types } from 'mongoose'
import { getServerAuthToken } from '@/lib/authToken'
import { NextRequest } from 'next/server'
import connectDB from '@/lib/db'
import User from '@/models/User'
import Organization from '@/models/Organization'
import { logError } from '@/lib/logging'

export interface TenantContext {
  organizationId: string
  organization: {
    _id: string
    name: string
    slug: string
    domain?: string
  }
}

/**
 * Get tenant context from request (JWT token)
 * Returns null for superadmin (they don't need tenant context)
 */
export async function getTenantFromRequest(req: NextRequest): Promise<TenantContext | null> {
  try {
    const token = await getServerAuthToken(req)
    
    // Superadmin doesn't need tenant context
    if (!token || token.role === 'superadmin') {
      return null
    }
    
    if (!token.organizationId) {
      return null
    }

    await connectDB()
    
    const organization = await Organization.findById(token.organizationId)
      .select('_id name slug domain')
      .lean() as {
        _id: { toString(): string } | string
        name: string
        slug: string
        domain?: string
      } | null

    if (!organization || Array.isArray(organization)) {
      return null
    }

    const orgId = typeof organization._id === 'string' ? organization._id : organization._id.toString()

    return {
      organizationId: orgId,
      organization: {
        _id: orgId,
        name: organization.name,
        slug: organization.slug,
        domain: organization.domain,
      },
    }
  } catch (error) {
    logError('Error getting tenant from request', { error })
    return null
  }
}

/**
 * Get tenant context from user ID
 */
export async function getTenantFromUserId(userId: string): Promise<TenantContext | null> {
  try {
    await connectDB()
    
    const user = await User.findById(userId)
      .populate('organization', 'name slug domain')
      .select('organization')
      .lean() as {
        organization?: {
          _id: { toString(): string } | string
          name: string
          slug: string
          domain?: string
        } | null
      } | null

    if (!user || !user.organization || Array.isArray(user.organization)) {
      return null
    }

    const org = user.organization
    const orgId = typeof org._id === 'string' ? org._id : org._id.toString()

    return {
      organizationId: orgId,
      organization: {
        _id: orgId,
        name: org.name,
        slug: org.slug,
        domain: org.domain,
      },
    }
  } catch (error) {
    logError('Error getting tenant from user ID', { error })
    return null
  }
}

/**
 * Add tenant filter to query
 */
export function addTenantFilter(query: any, organizationId: string | Types.ObjectId) {
  if (organizationId instanceof Types.ObjectId) {
    query.organization = organizationId
    return query
  }

  if (Types.ObjectId.isValid(organizationId)) {
    query.organization = new Types.ObjectId(organizationId)
  } else {
    query.organization = organizationId
  }
  return query
}

/**
 * Verify user belongs to organization
 */
export async function verifyUserOrganization(
  userId: string,
  organizationId: string
): Promise<boolean> {
  try {
    await connectDB()
    
    const user = await User.findOne({
      _id: userId,
      organization: organizationId,
    }).lean()

    return !!user
  } catch (error) {
    logError('Error verifying user organization', { error })
    return false
  }
}

