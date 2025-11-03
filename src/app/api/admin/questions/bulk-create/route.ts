import { NextResponse } from 'next/server'
import { auth } from '@/app/api/auth/[...nextauth]/route'
import connectDB from '@/lib/db'
import Question from '@/models/Question'

export async function POST(req: Request) {
  await connectDB()
  const session = await auth()
  if (!session || session.user.role !== 'admin') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { questions } = await req.json()
  const questionsWithCreator = (questions || []).map((q: any) => ({
    ...q,
    createdBy: (session as any).user.id,
  }))

  const created = await Question.insertMany(
    questionsWithCreator.map((q: any) => ({ ...q, isAIGenerated: true }))
  )
  return NextResponse.json(created)
}


