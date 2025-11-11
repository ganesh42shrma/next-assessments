import { NextRequest, NextResponse } from 'next/server'
import { getServerAuthToken } from '@/lib/authToken'
import connectDB from '@/lib/db'
import Question from '@/models/Question'
import { AppError, handleError } from '@/utils/errorHandler'
import { ROLES } from '@/utils/constants'
import { withApiLogger, apiLogger } from '@/lib/apiLogger'
import { HfInference } from '@huggingface/inference'

const HUGGINGFACE_API_KEY = process.env.HUGGINGFACE_API_KEY!
const HUGGINGFACE_MODEL = process.env.HUGGINGFACE_MODEL || 'moonshotai/Kimi-K2-Instruct'

const hf = new HfInference(HUGGINGFACE_API_KEY)

async function handlePOST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await connectDB()

    const token = await getServerAuthToken(request)
    if (!token || token.role !== ROLES.ADMIN) {
      throw new AppError('Unauthorized', 401)
    }

    const { id } = await params
    const body = await request.json()
    const { language } = body

    if (!language) {
      throw new AppError('Language is required', 400)
    }

    // Fetch the question
    const question = await Question.findById(id).lean() as any
    if (!question) {
      throw new AppError('Question not found', 404)
    }

    if (question.type !== 'code') {
      throw new AppError('Solution generation is only available for code questions', 400)
    }

    // Get language-specific config
    const languageConfig = question.codeConfigs?.find((cfg: any) => cfg.language === language)
    if (!languageConfig) {
      throw new AppError(`Language ${language} not found in question configuration`, 400)
    }

    // Build prompt for AI solution generation
    let prompt = `You are an expert programmer. Solve the following coding problem and provide a complete, working solution in ${language}.\n\n`
    prompt += `Problem Statement:\n${question.prompt}\n\n`

    // Add example if available
    if (languageConfig.exampleInput || languageConfig.exampleOutput) {
      prompt += `Example:\n`
      if (languageConfig.exampleInput) {
        prompt += `Input: ${languageConfig.exampleInput}\n`
      }
      if (languageConfig.exampleOutput) {
        prompt += `Expected Output: ${languageConfig.exampleOutput}\n`
      }
      prompt += `\n`
    }

    // Add starter code if available
    if (languageConfig.preCode) {
      prompt += `Starter Code:\n\`\`\`${language}\n${languageConfig.preCode}\n\`\`\`\n\n`
    }

    // Add test cases context (but not the actual test cases to avoid overfitting)
    if (languageConfig.testCases && languageConfig.testCases.length > 0) {
      prompt += `Note: There are ${languageConfig.testCases.length} test cases that your solution must pass.\n\n`
    }

    prompt += `Provide a complete, efficient solution in ${language}. Include proper code structure, comments if helpful, and ensure it handles edge cases.\n\n`
    prompt += `Solution:\n\`\`\`${language}\n`

    apiLogger.info('Generating AI solution', {
      questionId: id,
      language,
      promptLength: prompt.length,
    })

    // Generate solution using Hugging Face
    let solution = ''
    try {
      const chatResponse = await hf.chatCompletion({
        model: HUGGINGFACE_MODEL,
        messages: [{ role: 'user', content: prompt }],
        max_tokens: 2000,
        temperature: 0.3, // Lower temperature for more deterministic solutions
      })

      solution = chatResponse?.choices?.[0]?.message?.content || ''
    } catch (e) {
      // Fallback to textGeneration
      const gen = await hf.textGeneration({
        model: HUGGINGFACE_MODEL,
        inputs: prompt,
        parameters: {
          max_new_tokens: 2000,
          temperature: 0.3,
          return_full_text: false,
        },
      })
      solution = gen.generated_text || ''
    }

    if (!solution) {
      throw new AppError('Failed to generate solution', 500)
    }

    // Extract code from markdown code blocks if present
    const codeBlockRegex = new RegExp(`\`\`\`${language}\\s*\\n([\\s\\S]*?)\\n\`\`\``, 'i')
    const codeBlockMatch = solution.match(codeBlockRegex)
    if (codeBlockMatch) {
      solution = codeBlockMatch[1]
    } else {
      // Try generic code block
      const genericCodeBlockRegex = /```[\s\S]*?\n([\s\S]*?)\n```/
      const genericMatch = solution.match(genericCodeBlockRegex)
      if (genericMatch) {
        solution = genericMatch[1]
      } else {
        // Remove any leading/trailing markdown formatting
        solution = solution.replace(/^```[\w]*\n?/gm, '').replace(/\n?```$/gm, '').trim()
      }
    }

    // If there's starter code, merge it intelligently
    let finalSolution = solution
    if (languageConfig.preCode) {
      // Try to extract just the function/class from the AI solution
      // For now, use the AI solution as-is, but could be enhanced to merge with starter code
      finalSolution = solution
    }

    apiLogger.info('AI solution generated successfully', {
      questionId: id,
      language,
      solutionLength: finalSolution.length,
    })

    return NextResponse.json({
      success: true,
      solution: finalSolution,
    })
  } catch (error) {
    const { message, statusCode } = handleError(error)
    apiLogger.error('Failed to generate AI solution', {
      error: message,
      statusCode,
    })
    return NextResponse.json({ error: message }, { status: statusCode })
  }
}

export const POST = withApiLogger(handlePOST)

