import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/app/api/auth/[...nextauth]/route'
import connectDB from '@/lib/db'
import Question from '@/models/Question'
import { getTenantFromUserId } from '@/lib/tenant'
import { withApiLogger, apiLogger } from '@/lib/apiLogger'

async function handlePOST(req: NextRequest) {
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
  
  apiLogger.info('Bulk questions created', {
    count: created.length,
    adminId: (session as any).user.id,
    organizationId: tenant?.organizationId,
  })
  
  return NextResponse.json(created)
}

export const POST = withApiLogger(handlePOST)


