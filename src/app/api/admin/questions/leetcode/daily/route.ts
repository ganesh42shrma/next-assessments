import { NextRequest, NextResponse } from 'next/server'
import { getServerAuthToken } from '@/lib/authToken'
import { getDailyChallenge } from '@/lib/services/leetcodeService'
import { AppError, handleError } from '@/utils/errorHandler'
import { ROLES } from '@/utils/constants'
import { withApiLogger } from '@/lib/apiLogger'

async function handleGET(request: NextRequest) {
  try {
    const token = await getServerAuthToken(request)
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

export const GET = withApiLogger(handleGET)

