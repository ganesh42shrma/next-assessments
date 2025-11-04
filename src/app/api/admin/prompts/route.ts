import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/app/api/auth/[...nextauth]/route'
import connectDB from '@/lib/db'
import Prompt from '@/models/Prompt'

export async function GET(req: NextRequest) {
  try {
    const session = await auth()
    if (!session || session.user.role !== 'admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    await connectDB()

    const prompts = await Prompt.find({}).sort({ type: 1 }).lean()
    return NextResponse.json({ prompts })
  } catch (error: any) {
    console.error('Error fetching prompts:', error)
    return NextResponse.json({ error: error.message || 'Failed to fetch prompts' }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await auth()
    if (!session || session.user.role !== 'admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    await connectDB()

    const body = await req.json()
    const { type, title, description, prompt, variables } = body

    if (!type || !title || !prompt) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }

    // Check if prompt type already exists
    const existing = await Prompt.findOne({ type })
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
      })
      return NextResponse.json({ prompt: newPrompt }, { status: 201 })
    }
  } catch (error: any) {
    console.error('Error saving prompt:', error)
    return NextResponse.json({ error: error.message || 'Failed to save prompt' }, { status: 500 })
  }
}

