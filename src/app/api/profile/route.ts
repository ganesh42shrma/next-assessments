import { NextRequest, NextResponse } from 'next/server'
import { getServerAuthToken } from '@/lib/authToken'
import connectDB from '@/lib/db'
import User from '@/models/User'
import { AppError, handleError } from '@/utils/errorHandler'
import { withApiLogger, apiLogger } from '@/lib/apiLogger'

async function handleGET(request: NextRequest) {
  try {
    const token = await getServerAuthToken(request)
    if (!token) throw new AppError('Authentication required', 401)

    await connectDB()
    const user = await User.findById(token.sub).select('-password -resetToken -resetExpires').lean()
    if (!user) throw new AppError('User not found', 404)
    return NextResponse.json({ user })
  } catch (error) {
    const { message, statusCode } = handleError(error)
    return NextResponse.json({ error: message }, { status: statusCode })
  }
}

async function handlePUT(request: NextRequest) {
  try {
    const token = await getServerAuthToken(request)
    if (!token) throw new AppError('Authentication required', 401)

    const body = await request.json()
    const name = typeof body?.name === 'string' ? body.name.trim() : undefined
    const avatarUrl = typeof body?.avatarUrl === 'string' ? body.avatarUrl.trim() : undefined

    await connectDB()
    const user = await User.findById(token.sub)
    if (!user) throw new AppError('User not found', 404)

    if (name) user.name = name
    if (avatarUrl) user.avatarUrl = avatarUrl
    await user.save()

    apiLogger.info('User profile updated', {
      userId: token.sub,
      updatedFields: {
        name: !!name,
        avatarUrl: !!avatarUrl,
      },
    })

    const { password, resetToken, resetExpires, ...u } = user.toObject()
    return NextResponse.json({ user: u })
  } catch (error) {
    const { message, statusCode } = handleError(error)
    return NextResponse.json({ error: message }, { status: statusCode })
  }
}

export const GET = withApiLogger(handleGET)
export const PUT = withApiLogger(handlePUT)

