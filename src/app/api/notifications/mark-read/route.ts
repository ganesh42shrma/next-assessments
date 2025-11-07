import { NextRequest, NextResponse } from 'next/server'
import { getServerAuthToken } from '@/lib/authToken'
import connectDB from '@/lib/db'
import Notification from '@/models/Notification'
import { AppError, handleError } from '@/utils/errorHandler'
import { withApiLogger, apiLogger } from '@/lib/apiLogger'

async function handlePOST(request: NextRequest) {
  try {
    const token = await getServerAuthToken(request)
    if (!token) throw new AppError('Authentication required', 401)
    const body = await request.json()
    const ids: string[] = Array.isArray(body?.ids) ? body.ids : []
    if (!ids.length) throw new AppError('ids required', 400)
    await connectDB()
    const result = await Notification.updateMany({ _id: { $in: ids }, user: token.sub }, { $set: { readAt: new Date() } })
    
    apiLogger.debug('Notifications marked as read', {
      userId: token.sub,
      notificationIds: ids,
      markedCount: result.modifiedCount,
    })
    
    return NextResponse.json({ message: 'Marked as read' })
  } catch (error) {
    const { message, statusCode } = handleError(error)
    return NextResponse.json({ error: message }, { status: statusCode })
  }
}

export const POST = withApiLogger(handlePOST)

