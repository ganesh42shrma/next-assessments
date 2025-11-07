import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/app/api/auth/[...nextauth]/route'
import connectDB from '@/lib/db'
import Prompt from '@/models/Prompt'
import { getTenantFromUserId } from '@/lib/tenant'
import { withApiLogger } from '@/lib/apiLogger'

async function handleGET(
  req: NextRequest,
  context: { params: Promise<{ type: string }> }
) {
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
    
    const { type } = await context.params
    
    // Build query: prefer organization-specific, fallback to global
    const query: any = { type }
    if (tenant) {
      query.$or = [
        { organization: tenant.organizationId },
        { organization: null },
      ]
    } else if (session.user.role !== 'superadmin') {
      query.organization = null
    }
    
    const prompt = await Prompt.findOne(query).lean()

    if (!prompt) {
      return NextResponse.json({ error: 'Prompt not found' }, { status: 404 })
    }

    return NextResponse.json({ prompt })
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to fetch prompt' }, { status: 500 })
  }
}

async function handlePUT(
  req: NextRequest,
  context: { params: Promise<{ type: string }> }
) {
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

    const { type } = await context.params
    const body = await req.json()
    const { title, description, prompt, variables, isActive } = body

    // Check for existing prompt in organization or global
    const query: any = { type }
    if (tenant) {
      query.organization = tenant.organizationId
    } else {
      query.organization = null
    }
    
    const existing = await Prompt.findOne(query)

    if (existing) {
      existing.title = title ?? existing.title
      existing.description = description ?? existing.description
      existing.prompt = prompt ?? existing.prompt
      existing.variables = variables ?? existing.variables
      existing.isActive = isActive !== undefined ? isActive : existing.isActive
      existing.version = (existing.version || 1) + 1
      existing.updatedBy = (session as any).user.id
      await existing.save()
      return NextResponse.json({ prompt: existing })
    }

    // Creating a new prompt requires at minimum title and prompt
    if (!prompt || !title) {
      return NextResponse.json({ error: 'Prompt and title are required to create a new prompt' }, { status: 400 })
    }

    const newPrompt = await Prompt.create({
      type,
      title,
      description: description || '',
      prompt,
      variables: variables || [],
      isActive: isActive !== undefined ? isActive : true,
      updatedBy: (session as any).user.id,
      version: 1,
      organization: tenant?.organizationId || null,
    })
    return NextResponse.json({ prompt: newPrompt }, { status: 201 })
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to update prompt' }, { status: 500 })
  }
}

export const GET = withApiLogger(handleGET)
export const PUT = withApiLogger(handlePUT)

