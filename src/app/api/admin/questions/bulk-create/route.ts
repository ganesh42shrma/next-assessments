import { NextResponse } from 'next/server'
import { auth } from '@/app/api/auth/[...nextauth]/route'
import connectDB from '@/lib/db'
import Question from '@/models/Question'
import { getTenantFromUserId } from '@/lib/tenant'

export async function POST(req: Request) {
  await connectDB()
  const session = await auth()
  if (!session || (session.user.role !== 'admin' && session.user.role !== 'superadmin')) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  // Get tenant context
  const tenant = await getTenantFromUserId((session as any).user.id)
  if (!tenant && session.user.role !== 'superadmin') {
    return NextResponse.json({ error: 'Invalid organization' }, { status: 403 })
  }

  const { questions } = await req.json()
  const questionsWithCreator = (questions || []).map((q: any) => ({
    ...q,
    createdBy: (session as any).user.id,
    organization: tenant?.organizationId || null,
  }))

  const created = await Question.insertMany(
    questionsWithCreator.map((q: any) => ({ ...q, isAIGenerated: true }))
  )
  return NextResponse.json(created)
}


