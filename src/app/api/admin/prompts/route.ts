import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/app/api/auth/[...nextauth]/route'
import connectDB from '@/lib/db'
import Prompt from '@/models/Prompt'
import { getTenantFromUserId } from '@/lib/tenant'
import { withApiLogger, apiLogger } from '@/lib/apiLogger'

async function handleGET(req: NextRequest) {
  try {
    const session = await auth()
    if (!session || (session.user.role !== 'admin' && session.user.role !== 'superadmin')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    await connectDB()

    // Get tenant context
    const tenant = await getTenantFromUserId((session as any).user.id)
    
    // Build query: get organization-specific prompts and global prompts
    const query: any = {}
    if (tenant) {
      query.$or = [
        { organization: tenant.organizationId },
        { organization: null }, // Include global prompts
      ]
    } else if (session.user.role === 'superadmin') {
      // Superadmin sees all prompts
    } else {
      // Only global prompts if no tenant
      query.organization = null
    }

    const prompts = await Prompt.find(query).sort({ type: 1 }).lean()
    return NextResponse.json({ prompts })
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to fetch prompts' }, { status: 500 })
  }
}

async function handlePOST(req: NextRequest) {
  try {
    const session = await auth()
    if (
      !session ||
      (session.user.role !== 'admin' && session.user.role !== 'superadmin')
    ) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    await connectDB()

    // Get tenant context
    const tenant = await getTenantFromUserId((session as any).user.id)
    if (!tenant && session.user.role !== 'superadmin') {
      return NextResponse.json({ error: 'Invalid organization' }, { status: 403 })
    }

    const body = await req.json()
    const { type, title, description, prompt, variables } = body

    if (!type || !title || !prompt) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }

    // Check if prompt type already exists for this organization
    const query: any = { type }
    if (tenant) {
      query.organization = tenant.organizationId
    } else {
      query.organization = null // Global prompt
    }
    
    const existing = await Prompt.findOne(query)
    if (existing) {
      // Update existing prompt
      existing.title = title
      existing.description = description
      existing.prompt = prompt
      existing.variables = variables || []
      existing.version = (existing.version || 1) + 1
      existing.updatedBy = (session as any).user.id
      existing.isActive = true
      await existing.save()
      
      apiLogger.info('Prompt updated', {
        promptType: type,
        version: existing.version,
        userId: (session as any).user.id,
        organizationId: tenant?.organizationId,
      })
      
      return NextResponse.json({ prompt: existing })
    } else {
      // Create new prompt
      const newPrompt = await Prompt.create({
        type,
        title,
        description,
        prompt,
        variables: variables || [],
        updatedBy: (session as any).user.id,
        organization: tenant?.organizationId || null,
      })
      
      apiLogger.info('Prompt created', {
        promptType: type,
        promptId: newPrompt._id,
        userId: (session as any).user.id,
        organizationId: tenant?.organizationId,
      })
      
      return NextResponse.json({ prompt: newPrompt }, { status: 201 })
    }
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to save prompt' }, { status: 500 })
  }
}

export const GET = withApiLogger(handleGET)
export const POST = withApiLogger(handlePOST)

