import { NextRequest, NextResponse } from 'next/server'
import connectDB from '@/lib/db'
import User from '@/models/User'
import { AppError, handleError } from '@/utils/errorHandler'
import { withApiLogger, apiLogger } from '@/lib/apiLogger'

async function handlePOST(request: NextRequest) {
  try {
    const body = await request.json()
    const token: string | undefined = body?.token
    const newPassword: string | undefined = body?.newPassword ?? body?.password

    if (!token) {
      throw new AppError('Token is required', 400)
    }
    if (!newPassword || newPassword.length < 6) {
      throw new AppError('Password must be at least 6 characters', 400)
    }

    await connectDB()

    const user = await User.findOne({
      resetToken: token,
      resetExpires: { $gt: Date.now() }
    })

    if (!user) {
      throw new AppError('Invalid or expired reset token', 400)
    }

    // Update password
    user.password = newPassword
    user.resetToken = undefined
    user.resetExpires = undefined
    await user.save()

    apiLogger.info('Password reset completed', {
      userId: user._id,
      email: user.email,
    })

    return NextResponse.json(
      { message: 'Password reset successfully' },
      { status: 200 }
    )
  } catch (error) {
    const { message, statusCode } = handleError(error)
    return NextResponse.json(
      { error: message },
      { status: statusCode }
    )
  }
}

export const POST = withApiLogger(handlePOST)
