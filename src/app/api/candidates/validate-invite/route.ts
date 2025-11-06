import { NextRequest, NextResponse } from 'next/server'
import connectDB from '@/lib/db'
import User from '@/models/User'
import { AppError, handleError } from '@/utils/errorHandler'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const token = searchParams.get('token')

    if (!token) {
      throw new AppError('Invite token is required', 400)
    }

    await connectDB()

    const user = await User.findOne({
      resetToken: token,
      resetExpires: { $gt: new Date() }
    }).select('email name')

    if (!user) {
      throw new AppError('Invalid or expired invitation token', 400)
    }

    return NextResponse.json(
      { 
        valid: true,
        email: user.email,
        name: user.name,
      },
      { status: 200 }
    )
  } catch (error) {
    const { message, statusCode } = handleError(error)
    return NextResponse.json(
      { error: message, valid: false },
      { status: statusCode }
    )
  }
}




