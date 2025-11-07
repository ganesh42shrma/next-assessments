import { NextRequest, NextResponse } from 'next/server'
import connectDB from '@/lib/db'
import Assignment from '@/models/Assignment'
import User from '@/models/User'
import { AppError, handleError } from '@/utils/errorHandler'
import crypto from 'crypto'
import { sendEmailVerificationEmail } from '@/lib/sesMailer'
import { withApiLogger, apiLogger } from '@/lib/apiLogger'

async function handlePOST(request: NextRequest) {
  try {
    const { email } = await request.json()
    if (!email) {
      throw new AppError('Email is required', 400)
    }

    await connectDB()

    const user = await User.findOne({ email: email.toLowerCase() })
    if (!user) {
      throw new AppError('User not found', 404)
    }

    if (user.emailVerified) {
      return NextResponse.json({ message: 'Email already verified' }, { status: 200 })
    }

    // Generate verification token with expiry aligned to the user's nearest active assignment expiry
    const token = crypto.randomBytes(32).toString('hex')

    let expires = new Date(Date.now() + 24 * 3600 * 1000) // default 24h
    try {
      const nearestActiveAssignment: any = await Assignment.findOne({
        assignedTo: user._id,
        status: 'active',
        expiresAt: { $gt: new Date() },
      })
        .sort({ expiresAt: 1 })
        .select('expiresAt')
        .lean()
      if (nearestActiveAssignment && nearestActiveAssignment.expiresAt) {
        expires = nearestActiveAssignment.expiresAt as Date
      }
    } catch {}
    user.emailVerificationToken = token
    user.emailVerificationExpires = expires
    await user.save()

    const verificationLink = `${process.env.NEXTAUTH_URL}/api/auth/verify-email?token=${token}`
    await sendEmailVerificationEmail(user.email, user.name || 'User', verificationLink)

    apiLogger.info('Verification email resent', {
      userId: user._id,
      email: user.email,
      expiresAt: expires,
    })

    return NextResponse.json({ message: 'Verification email sent' }, { status: 200 })
  } catch (error) {
    const { message, statusCode } = handleError(error)
    return NextResponse.json({ error: message }, { status: statusCode })
  }
}

export const POST = withApiLogger(handlePOST)


