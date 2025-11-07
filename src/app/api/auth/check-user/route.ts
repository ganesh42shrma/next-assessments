import { NextRequest, NextResponse } from 'next/server'
import connectDB from '@/lib/db'
import User from '@/models/User'
import { AppError, handleError } from '@/utils/errorHandler'
import { withApiLogger } from '@/lib/apiLogger'

async function handlePOST(request: NextRequest) {
  try {
    const body = await request.json()
    const { email } = body

    if (!email) {
      throw new AppError('Email is required', 400)
    }

    await connectDB()

    const user = (await User.findOne({ email: email.toLowerCase() })
      .select('email emailVerified password role')
      .lean()) as any

    if (!user) {
      return NextResponse.json({
        exists: false,
      })
    }

    return NextResponse.json({
      exists: true,
      hasPassword: !!user.password,
      emailVerified: user.emailVerified || false,
      role: user.role,
    })
  } catch (error) {
    const { message, statusCode } = handleError(error)
    return NextResponse.json(
      { error: message },
      { status: statusCode }
    )
  }
}

export const POST = withApiLogger(handlePOST)

