import { NextRequest, NextResponse } from 'next/server'
import { getServerAuthToken } from '@/lib/authToken'
import connectDB from '@/lib/db'
import EmailTemplate from '@/models/EmailTemplate'
import { AppError, handleError } from '@/utils/errorHandler'
import { ROLES } from '@/utils/constants'
import { getTenantFromRequest } from '@/lib/tenant'
import { withApiLogger } from '@/lib/apiLogger'

async function handleGET(request: NextRequest) {
  try {
    const token = await getServerAuthToken(request)
    if (!token) throw new AppError('Authentication required', 401)
    if (token.role !== ROLES.ADMIN && token.role !== ROLES.HR && token.role !== ROLES.SUPERADMIN) {
      throw new AppError('Insufficient permissions', 403)
    }

    await connectDB()

    // Get tenant context
    const tenant = await getTenantFromRequest(request)
    
    const { searchParams } = new URL(request.url)
    const key = searchParams.get('key')

    // Build query: prefer organization-specific, fallback to global
    const query: any = {}
    if (tenant) {
      query.$or = [
        { organization: tenant.organizationId },
        { organization: null }, // Include global templates
      ]
    } else if (token.role !== ROLES.SUPERADMIN) {
      query.organization = null // Only global templates
    }

    if (key) {
      const keyQuery = { ...query, key }
      const tpl = await EmailTemplate.findOne(keyQuery).lean()
      if (!tpl) return NextResponse.json({ template: null })
      return NextResponse.json({ template: tpl })
    }

    const templates = await EmailTemplate.find(query).sort({ key: 1 }).lean()
    return NextResponse.json({ templates })
  } catch (error) {
    const { message, statusCode } = handleError(error)
    return NextResponse.json({ error: message }, { status: statusCode })
  }
}

async function handlePUT(request: NextRequest) {
  try {
    const token = await getServerAuthToken(request)
    if (!token) throw new AppError('Authentication required', 401)
    if (token.role !== ROLES.ADMIN && token.role !== ROLES.HR && token.role !== ROLES.SUPERADMIN) {
      throw new AppError('Insufficient permissions', 403)
    }

    await connectDB()

    // Get tenant context
    const tenant = await getTenantFromRequest(request)
    if (!tenant && token.role !== ROLES.SUPERADMIN) {
      throw new AppError('Invalid organization', 403)
    }

    const body = await request.json()
    const key = String(body?.key || '').trim().toLowerCase()
    const name = String(body?.name || '').trim()
    const subject = String(body?.subject || '').trim()
    const html = String(body?.html || '').trim()

    if (!key || !subject || !html || !name) throw new AppError('key, name, subject and html are required', 400)

    // Find or create template for this organization
    const query: any = { key }
    if (tenant) {
      query.organization = tenant.organizationId
    } else {
      query.organization = null // Global template
    }

    const updated = await EmailTemplate.findOneAndUpdate(
      query,
      { key, name, subject, html, updatedBy: token.sub, organization: tenant?.organizationId || null },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    )

    return NextResponse.json({ template: updated })
  } catch (error) {
    const { message, statusCode } = handleError(error)
    return NextResponse.json({ error: message }, { status: statusCode })
  }
}

export const GET = withApiLogger(handleGET)
export const PUT = withApiLogger(handlePUT)




