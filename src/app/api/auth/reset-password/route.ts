import { NextRequest, NextResponse } from 'next/server'
import connectDB from '@/lib/db'
import User from '@/models/User'
import { passwordResetSchema } from '@/utils/validators'
import { AppError, handleError } from '@/utils/errorHandler'
import crypto from 'crypto'
import { sendPasswordResetEmail } from '@/lib/sesMailer'
import { withApiLogger, apiLogger } from '@/lib/apiLogger'

async function handlePOST(request: NextRequest) {
  try {
    const body = await request.json()
    const { email } = passwordResetSchema.parse(body)

    await connectDB()

    const user = await User.findOne({ email })
    if (!user) {
      // Don't reveal if user exists or not
      return NextResponse.json(
        { message: 'If an account with that email exists, a password reset link has been sent.' },
        { status: 200 }
      )
    }

    // Generate reset token
    const resetToken = crypto.randomBytes(32).toString('hex')
    const resetExpires = new Date(Date.now() + 3600000) // 1 hour

    user.resetToken = resetToken
    user.resetExpires = resetExpires
    await user.save()

    // Send reset email
    const resetUrl = `${process.env.NEXTAUTH_URL}/reset-password/confirm?token=${resetToken}`
    await sendPasswordResetEmail(email, resetUrl)

    apiLogger.info('Password reset email sent', {
      email,
      userId: user._id,
    })

    return NextResponse.json(
      { message: 'If an account with that email exists, a password reset link has been sent.' },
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
