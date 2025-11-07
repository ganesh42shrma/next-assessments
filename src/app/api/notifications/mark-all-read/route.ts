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
    await connectDB()
    const result = await Notification.updateMany({ user: token.sub, readAt: null }, { $set: { readAt: new Date() } })
    
    apiLogger.debug('All notifications marked as read', {
      userId: token.sub,
      markedCount: result.modifiedCount,
    })
    
    return NextResponse.json({ message: 'All marked as read' })
  } catch (error) {
    const { message, statusCode } = handleError(error)
    return NextResponse.json({ error: message }, { status: statusCode })
  }
}

export const POST = withApiLogger(handlePOST)

