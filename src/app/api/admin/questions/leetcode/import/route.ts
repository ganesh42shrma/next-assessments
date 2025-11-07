import { NextRequest, NextResponse } from 'next/server'
import { getServerAuthToken } from '@/lib/authToken'
import connectDB from '@/lib/db'
import Question from '@/models/Question'
import { getLeetCodeProblem } from '@/lib/services/leetcodeService'
import { convertLeetCodeToQuestion } from '@/lib/services/leetcodeConverter'
import { AppError, handleError } from '@/utils/errorHandler'
import { ROLES } from '@/utils/constants'
import { withApiLogger, apiLogger } from '@/lib/apiLogger'

async function handlePOST(request: NextRequest) {
  try {
    await connectDB()

    const token = await getServerAuthToken(request)
    if (!token || token.role !== ROLES.ADMIN) {
      throw new AppError('Unauthorized', 401)
    }

    const body = await request.json()
    const { titleSlug, languagePreference } = body

    if (!titleSlug) {
      throw new AppError('titleSlug is required', 400)
    }

    // Check if problem already imported
    const existing = await Question.findOne({
      leetCodeTitleSlug: titleSlug,
      isLeetCodeImported: true,
    })

    if (existing) {
      return NextResponse.json({
        error: 'This LeetCode problem has already been imported',
        questionId: existing._id,
      })
    }

    // Fetch problem from LeetCode
    const leetcodeProblem = await getLeetCodeProblem(titleSlug)
    apiLogger.info('LeetCode problem fetched', {
      titleSlug,
      title: leetcodeProblem.title,
      difficulty: leetcodeProblem.difficulty,
    })

    // Convert to our format
    const questionData = convertLeetCodeToQuestion(
      leetcodeProblem,
      languagePreference || ['javascript', 'python']
    )

    // Create question
    const question = await Question.create({
      ...questionData,
      createdBy: token.sub, // user ID from token
    })
    
    apiLogger.info('LeetCode problem imported', {
      questionId: question._id,
      titleSlug,
      title: question.title,
      createdBy: token.sub,
    })

    return NextResponse.json({
      success: true,
      question: {
        id: question._id,
        title: question.title,
        type: question.type,
      },
    })
  } catch (error) {
    const { message, statusCode } = handleError(error)
    return NextResponse.json({ error: message }, { status: statusCode })
  }
}

export const POST = withApiLogger(handlePOST)

