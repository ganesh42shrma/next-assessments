import { NextRequest, NextResponse } from 'next/server'
import { getToken } from 'next-auth/jwt'
import connectDB from '@/lib/db'
import Notification from '@/models/Notification'
import { AppError, handleError } from '@/utils/errorHandler'

export async function POST(request: NextRequest) {
  try {
    const token = await getToken({ req: request, secret: process.env.NEXTAUTH_SECRET })
    if (!token) throw new AppError('Authentication required', 401)
    const body = await request.json()
    const ids: string[] = Array.isArray(body?.ids) ? body.ids : []
    if (!ids.length) throw new AppError('ids required', 400)
    await connectDB()
    await Notification.updateMany({ _id: { $in: ids }, user: token.sub }, { $set: { readAt: new Date() } })
    return NextResponse.json({ message: 'Marked as read' })
  } catch (error) {
    const { message, statusCode } = handleError(error)
    return NextResponse.json({ error: message }, { status: statusCode })
  }
}





