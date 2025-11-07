import { NextRequest, NextResponse } from 'next/server'
import { getServerAuthToken } from '@/lib/authToken'
import { submitCodeAndWait, getLanguageId, wrapCodeForExecution } from '@/lib/judge0Client'
import { AppError, handleError } from '@/utils/errorHandler'
import { withApiLogger, apiLogger } from '@/lib/apiLogger'

async function handlePOST(request: NextRequest) {
  try {
    const token = await getServerAuthToken(request)
    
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
    
    apiLogger.info('Code execution started', {
      userId: token.sub,
      language,
      languageId,
      codeLength: sourceCode.length,
    })

    const result = await submitCodeAndWait(wrappedCode, languageId, processedStdin, expectedOutput)

    apiLogger.info('Code execution completed', {
      userId: token.sub,
      language,
      statusId: result.status?.id,
      statusDescription: result.status?.description,
    })

    return NextResponse.json(result)
  } catch (error) {
    const { message, statusCode } = handleError(error)
    return NextResponse.json(
      { error: message },
      { status: statusCode }
    )
  }
}

export const POST = withApiLogger(handlePOST)
