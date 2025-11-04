import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/app/api/auth/[...nextauth]/route'
import connectDB from '@/lib/db'
import Prompt from '@/models/Prompt'

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ type: string }> }
) {
  try {
    const session = await auth()
    if (!session || session.user.role !== 'admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    await connectDB()

    const { type } = await context.params
    const prompt = await Prompt.findOne({ type }).lean()

    if (!prompt) {
      return NextResponse.json({ error: 'Prompt not found' }, { status: 404 })
    }

    return NextResponse.json({ prompt })
  } catch (error: any) {
    console.error('Error fetching prompt:', error)
    return NextResponse.json({ error: error.message || 'Failed to fetch prompt' }, { status: 500 })
  }
}

export async function PUT(
  req: NextRequest,
  context: { params: Promise<{ type: string }> }
) {
  try {
    const session = await auth()
    if (!session || session.user.role !== 'admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    await connectDB()

    const { type } = await context.params
    const body = await req.json()
    const { title, description, prompt, variables, isActive } = body

    const existing = await Prompt.findOne({ type })
    if (!existing) {
      return NextResponse.json({ error: 'Prompt not found' }, { status: 404 })
    }

    existing.title = title ?? existing.title
    existing.description = description ?? existing.description
    existing.prompt = prompt ?? existing.prompt
    existing.variables = variables ?? existing.variables
    existing.isActive = isActive !== undefined ? isActive : existing.isActive
    existing.version = (existing.version || 1) + 1
    existing.updatedBy = (session as any).user.id

    await existing.save()

    return NextResponse.json({ prompt: existing })
  } catch (error: any) {
    console.error('Error updating prompt:', error)
    return NextResponse.json({ error: error.message || 'Failed to update prompt' }, { status: 500 })
  }
}

