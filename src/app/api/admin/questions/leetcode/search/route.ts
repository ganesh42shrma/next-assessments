import { NextRequest, NextResponse } from 'next/server'
import { getServerAuthToken } from '@/lib/authToken'
import { searchLeetCodeProblems } from '@/lib/services/leetcodeService'
import { AppError, handleError } from '@/utils/errorHandler'
import { ROLES } from '@/utils/constants'
import { withApiLogger } from '@/lib/apiLogger'

async function handlePOST(request: NextRequest) {
  try {
    const token = await getServerAuthToken(request)
    if (!token || token.role !== ROLES.ADMIN) {
      throw new AppError('Unauthorized', 401)
    }

    const body = await request.json()
    const { difficulty, tags, limit, skip } = body

    const result = await searchLeetCodeProblems({
      difficulty: difficulty?.toUpperCase(), // EASY, MEDIUM, HARD
      tags: Array.isArray(tags) ? tags : tags ? [tags] : undefined,
      limit: limit || 20,
      skip: skip || 0,
    })

    // Handle different response formats
    const problems = Array.isArray(result) 
      ? result 
      : result?.problems 
      ? result.problems 
      : result?.data?.problems 
      ? result.data.problems 
      : []

    return NextResponse.json({ problems })
  } catch (error) {
    const { message, statusCode } = handleError(error)
    return NextResponse.json({ error: message }, { status: statusCode })
  }
}

export const POST = withApiLogger(handlePOST)

