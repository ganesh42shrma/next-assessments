import { NextRequest, NextResponse } from 'next/server'
import connectDB from '@/lib/db'
import User from '@/models/User'
import { AppError, handleError } from '@/utils/errorHandler'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const token = searchParams.get('token')

    if (!token) {
      throw new AppError('Verification token is required', 400)
    }

    await connectDB()

    const user = await User.findOne({
      emailVerificationToken: token,
      emailVerificationExpires: { $gt: new Date() }
    })

    if (!user) {
      throw new AppError('Invalid or expired verification token', 400)
    }

    // Verify email and clear token
    user.emailVerified = true
    user.emailVerificationToken = undefined
    user.emailVerificationExpires = undefined
    await user.save()

    // Redirect to login with success message
    const loginUrl = `${process.env.NEXTAUTH_URL}/login?verified=true`
    return NextResponse.redirect(loginUrl)
  } catch (error) {
    const { message, statusCode } = handleError(error)
    // Redirect to login with error
    const loginUrl = `${process.env.NEXTAUTH_URL}/login?error=${encodeURIComponent(message)}`
    return NextResponse.redirect(loginUrl)
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { token } = body

    if (!token) {
      throw new AppError('Verification token is required', 400)
    }

    await connectDB()

    const user = await User.findOne({
      emailVerificationToken: token,
      emailVerificationExpires: { $gt: new Date() }
    })

    if (!user) {
      throw new AppError('Invalid or expired verification token', 400)
    }

    // Verify email and clear token
    user.emailVerified = true
    user.emailVerificationToken = undefined
    user.emailVerificationExpires = undefined
    await user.save()

    return NextResponse.json(
      { message: 'Email verified successfully' },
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




