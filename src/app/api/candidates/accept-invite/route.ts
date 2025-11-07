import { NextRequest, NextResponse } from 'next/server'
import connectDB from '@/lib/db'
import User from '@/models/User'
import { AppError, handleError } from '@/utils/errorHandler'
import { z } from 'zod'
import Notification from '@/models/Notification'
import { verifyUserOrganization } from '@/lib/tenant'
import { withApiLogger, apiLogger } from '@/lib/apiLogger'

const acceptInviteSchema = z.object({
  token: z.string().min(1, 'Invite token is required'),
  name: z.string().min(1, 'Name is required'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
})

async function handlePOST(request: NextRequest) {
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

    // Single-step: verify email immediately upon successful password setup
    user.emailVerified = true
    user.emailVerificationToken = undefined
    user.emailVerificationExpires = undefined

    await user.save()

    apiLogger.info('Candidate accepted invite and completed setup', {
      userId: user._id,
      userEmail: user.email,
      userName: user.name,
      invitedBy: user.invitedBy,
      organizationId: user.organization,
    })

    // Notify inviter (HR/admin)
    if (user.invitedBy) {
      await Notification.create({
        user: user.invitedBy,
        title: 'Invitation completed',
        body: `${user.name} has set a password and verified their email.`,
        type: 'success',
        meta: { userId: user._id },
      })
    }

    return NextResponse.json(
      {
        message: 'Account created successfully. Your email is now verified, you can log in.',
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

export const POST = withApiLogger(handlePOST)

