import { NextRequest, NextResponse } from 'next/server'
import { getToken } from 'next-auth/jwt'
import { submitCodeAndWait, getLanguageId, wrapCodeForExecution } from '@/lib/judge0Client'
import { AppError, handleError } from '@/utils/errorHandler'

export async function POST(request: NextRequest) {
  try {
    const token = await getToken({ req: request, secret: process.env.NEXTAUTH_SECRET })
    
    if (!token) {
      throw new AppError('Authentication required', 401)
    }

    const body = await request.json()
    const { sourceCode, language, stdin, expectedOutput, functionName } = body

    if (!sourceCode || !language) {
      throw new AppError('Source code and language are required', 400)
    }

    // Wrap the code for execution
    const { wrappedCode, processedStdin } = wrapCodeForExecution(sourceCode, language, stdin || '', functionName)

    const languageId = getLanguageId(language)
    const result = await submitCodeAndWait(wrappedCode, languageId, processedStdin, expectedOutput)

    return NextResponse.json(result)
  } catch (error) {
    const { message, statusCode } = handleError(error)
    return NextResponse.json(
      { error: message },
      { status: statusCode }
    )
  }
}
