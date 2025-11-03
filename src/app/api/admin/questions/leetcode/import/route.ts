import { NextRequest, NextResponse } from 'next/server'
import { getToken } from 'next-auth/jwt'
import connectDB from '@/lib/db'
import Question from '@/models/Question'
import { getLeetCodeProblem } from '@/lib/services/leetcodeService'
import { convertLeetCodeToQuestion } from '@/lib/services/leetcodeConverter'
import { AppError, handleError } from '@/utils/errorHandler'
import { ROLES } from '@/utils/constants'

export async function POST(request: NextRequest) {
  try {
    await connectDB()

    const token = await getToken({ req: request, secret: process.env.NEXTAUTH_SECRET })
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
    try {
      console.log(`[MCP][Route] Importing slug="${titleSlug}" title="${leetcodeProblem.title}" dif=${leetcodeProblem.difficulty}`)
      const exPrev = (leetcodeProblem.examples || []).slice(0, 3).map((e) => `(${(e.input || '').replace(/\s+/g, ' ').slice(0, 40)}) -> ${(e.output || '').replace(/\s+/g, ' ').slice(0, 40)}`)
      console.log(`[MCP][Route] Examples: ${exPrev.join(' | ') || 'none'}`)
    } catch {}

    // Convert to our format
    const questionData = convertLeetCodeToQuestion(
      leetcodeProblem,
      languagePreference || ['javascript', 'python']
    )

    try {
      const cfgs = (questionData.codeConfigs || []).map((c: any) => ({ lang: c.language, tests: (c.testCases || []).length }))
      console.log(`[MCP][Route] Converted codeConfigs: ${cfgs.map((c: any) => `${c.lang}:${c.tests}`).join(', ')}`)
    } catch {}

    // Create question
    const question = await Question.create({
      ...questionData,
      createdBy: token.sub, // user ID from token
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

