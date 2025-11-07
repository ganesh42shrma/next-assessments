import { NextRequest, NextResponse } from 'next/server'
import { getServerAuthToken } from '@/lib/authToken'
import connectDB from '@/lib/db'
import Notification from '@/models/Notification'
import { AppError, handleError } from '@/utils/errorHandler'
import { getTenantFromRequest } from '@/lib/tenant'
import { withApiLogger } from '@/lib/apiLogger'

async function handleGET(request: NextRequest) {
  try {
    const token = await getServerAuthToken(request)
    if (!token) throw new AppError('Authentication required', 401)

    await connectDB()

    const { searchParams } = new URL(request.url)
    const countOnly = searchParams.get('count') === 'true'
    const read = searchParams.get('read')
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '10')

    const query: any = { user: token.sub }
    if (read === 'false') query.readAt = null
    if (read === 'true') query.readAt = { $ne: null }

    if (countOnly) {
      const unreadCount = await Notification.countDocuments({ user: token.sub, readAt: null })
      return NextResponse.json({ unreadCount })
    }

    const notifications = await Notification.find(query)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean()
    const total = await Notification.countDocuments(query)

    return NextResponse.json({
      notifications,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) }
    })
  } catch (error) {
    const { message, statusCode } = handleError(error)
    return NextResponse.json({ error: message }, { status: statusCode })
  }
}

export const GET = withApiLogger(handleGET)
