import { NextRequest, NextResponse } from 'next/server'
import connectDB from '@/lib/db'
import User from '@/models/User'
import { AppError, handleError } from '@/utils/errorHandler'
import { sendEmailVerificationEmail } from '@/lib/sesMailer'
import crypto from 'crypto'
import { z } from 'zod'
import Notification from '@/models/Notification'

const acceptInviteSchema = z.object({
  token: z.string().min(1, 'Invite token is required'),
  name: z.string().min(1, 'Name is required'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
})

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { token, name, password } = acceptInviteSchema.parse(body)

    await connectDB()

    // Find user by invite token
    const user = await User.findOne({
      resetToken: token,
      resetExpires: { $gt: new Date() }
    })

    if (!user) {
      throw new AppError('Invalid or expired invitation token', 400)
    }

    // Update user with name and password
    user.name = name
    user.password = password
    user.resetToken = undefined
    user.resetExpires = undefined

    // Generate email verification token
    const verificationToken = crypto.randomBytes(32).toString('hex')
    const verificationExpires = new Date(Date.now() + 24 * 3600000) // 24 hours
    
    user.emailVerificationToken = verificationToken
    user.emailVerificationExpires = verificationExpires

    await user.save()

    // Send email verification email
    const verificationLink = `${process.env.NEXTAUTH_URL}/api/auth/verify-email?token=${verificationToken}`
    await sendEmailVerificationEmail(
      user.email,
      user.name,
      verificationLink
    )

    // Notify inviter (HR/admin)
    if (user.invitedBy) {
      await Notification.create({
        user: user.invitedBy,
        title: 'Invitation accepted',
        body: `${user.name} has set a password. Awaiting email verification.`,
        type: 'success',
        meta: { userId: user._id },
      })
    }

    return NextResponse.json(
      { 
        message: 'Account created successfully. Please check your email to verify your account.',
        user: {
          _id: user._id,
          email: user.email,
          name: user.name,
          emailVerified: user.emailVerified,
        }
      },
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

