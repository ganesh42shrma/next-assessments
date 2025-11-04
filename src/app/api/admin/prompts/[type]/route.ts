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
    })
    return NextResponse.json({ prompt: newPrompt }, { status: 201 })
  } catch (error: any) {
    console.error('Error updating prompt:', error)
    return NextResponse.json({ error: error.message || 'Failed to update prompt' }, { status: 500 })
  }
}

