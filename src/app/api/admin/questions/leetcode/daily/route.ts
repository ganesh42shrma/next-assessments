import { NextRequest, NextResponse } from 'next/server'
import { getToken } from 'next-auth/jwt'
import { getDailyChallenge } from '@/lib/services/leetcodeService'
import { AppError, handleError } from '@/utils/errorHandler'
import { ROLES } from '@/utils/constants'

export async function GET(request: NextRequest) {
  try {
    const token = await getToken({ req: request, secret: process.env.NEXTAUTH_SECRET })
    if (!token || token.role !== ROLES.ADMIN) {
      throw new AppError('Unauthorized', 401)
    }

    const dailyChallenge = await getDailyChallenge()

    return NextResponse.json({ dailyChallenge })
  } catch (error) {
    const { message, statusCode } = handleError(error)
    return NextResponse.json({ error: message }, { status: statusCode })
  }
}

