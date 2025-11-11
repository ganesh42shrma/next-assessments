import axios from 'axios'
import { JUDGE0_LANGUAGES } from '@/utils/constants'
import { AppError } from '@/utils/errorHandler'
import { logError, logInfo, logWarn } from '@/lib/logging'

// Judge0 Cloud API Configuration
const JUDGE0_API_KEY = process.env.JUDGE0_API_KEY || process.env.JUDGE0_RAPIDAPI_KEY
const JUDGE0_API_BASE_URL = process.env.JUDGE0_API_BASE_URL || 'https://api.judge0.com'
const JUDGE0_RAPIDAPI_HOST = process.env.JUDGE0_RAPIDAPI_HOST || 'judge0-ce.p.rapidapi.com'

// Determine if using RapidAPI or direct API
const isRapidAPI = !!process.env.JUDGE0_RAPIDAPI_KEY

// Judge0 Cloud API client
const judge0Client = axios.create({
  baseURL: JUDGE0_API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
    ...(isRapidAPI
      ? {
          'X-RapidAPI-Key': JUDGE0_API_KEY!,
          'X-RapidAPI-Host': JUDGE0_RAPIDAPI_HOST,
        }
      : {
          'Authorization': `Bearer ${JUDGE0_API_KEY}`,
        }),
  },
  timeout: 30000, // 30 seconds timeout
})

export interface Judge0Submission {
  language_id: number
  source_code: string
  stdin?: string
  expected_output?: string
}

export interface Judge0Result {
  status: {
    id: number
    description: string
  }
  stdout?: string
  stderr?: string
  compile_output?: string
  time?: string
  memory?: string
}

/**
 * Execute code using Judge0 Cloud API
 * Supports all languages with stdin support
 */
async function executeWithJudge0Cloud(
  sourceCode: string,
  languageId: number,
  stdin?: string,
  expectedOutput?: string,
  cpuTimeLimit: number = 5,
  memoryLimit: number = 128000
): Promise<Judge0Result> {
  if (!JUDGE0_API_KEY) {
    throw new AppError('JUDGE0_API_KEY is not configured. Please set it in your environment variables.', 500)
  }

  try {
    try {
      const srcLen = (sourceCode || '').length
      const srcPrev = (sourceCode || '').slice(0, 200)
      const stdinPrev = (stdin || '').toString().slice(0, 160)
      const expPrev = (expectedOutput || '').toString().slice(0, 160)
      logInfo('[Judge0][Cloud][REQ]', {
        languageId,
        sourceLength: srcLen,
        sourcePreview: `${srcPrev}${srcLen > 200 ? '…' : ''}`,
        stdinPreview: `${stdinPrev}${(stdin || '').length > 160 ? '…' : ''}`,
        expectedPreview: `${expPrev}${(expectedOutput || '').length > 160 ? '…' : ''}`,
        cpuTimeLimit,
      })
    } catch {}

    // Prepare request body according to Judge0 API format
    const requestBody: any = {
      source_code: sourceCode,
      language_id: languageId,
      cpu_time_limit: cpuTimeLimit,
      memory_limit: memoryLimit,
    }

    // Add stdin if provided (now supported for all languages!)
    if (stdin !== undefined && stdin !== null && stdin !== '') {
      requestBody.stdin = stdin
    }

    // Add expected output if provided
    if (expectedOutput !== undefined && expectedOutput !== null && expectedOutput !== '') {
      requestBody.expected_output = expectedOutput
    }

    // Submit to Judge0 Cloud API
    // Note: wait=true and base64_encoded=false are passed as query parameters
    const response = await judge0Client.post('/submissions', requestBody, {
      params: {
        base64_encoded: 'false',
        wait: 'true',
      },
    })

    // Map Judge0 Cloud API response to Judge0Result format
    const data = response.data

    // Handle both direct response and token-based response
    if (data.token) {
      // Asynchronous submission - need to poll (shouldn't happen with wait=true, but handle it)
      logWarn('[Judge0][Cloud] Received token instead of result. Polling not implemented. Using wait=true is recommended.')
      throw new AppError('Asynchronous submission received but polling not implemented. Use wait=true for synchronous execution.', 500)
    }

    // Map response to our format
    const result: Judge0Result = {
      status: {
        id: data.status?.id || (data.stdout ? 3 : 6),
        description: data.status?.description || (data.stdout ? 'Accepted' : 'Runtime Error'),
      },
      stdout: data.stdout || '',
      stderr: data.stderr || null,
      compile_output: data.compile_output || null,
      time: data.time?.toString() || '0',
      memory: data.memory?.toString() || '0',
    }

    return result
  } catch (error: any) {
    const details = error?.response?.data || error?.message || 'Unknown error'
    logError('Judge0 Cloud API execution error', { details })
    
    // Handle specific error cases
    if (error?.response?.status === 401) {
      throw new AppError('Judge0 API authentication failed. Please check your API key.', 401)
    }
    if (error?.response?.status === 429) {
      throw new AppError('Judge0 API rate limit exceeded. Please try again later.', 429)
    }
    if (error?.response?.status === 403) {
      throw new AppError('Judge0 API access forbidden. Please check your API key permissions.', 403)
    }

    // Network/DNS timeouts or host resolution errors → graceful fallback
    const networkCodes = new Set(['ENOTFOUND', 'ECONNREFUSED', 'ECONNRESET', 'ETIMEDOUT'])
    const errCode = (error?.code || '').toString().toUpperCase()
    if (networkCodes.has(errCode)) {
      return {
        status: { id: 6, description: 'Runtime Error' },
        stdout: '',
        stderr: `Judge0 network error (${errCode}): unable to reach execution service`,
        compile_output: '',
        time: '0',
        memory: '0',
      }
    }

    throw new AppError(`Failed to execute code: ${JSON.stringify(details)}`, 500)
  }
}

// Legacy functions kept for backwards compatibility but simplified
export async function submitCode(submission: Judge0Submission): Promise<string> {
  // Not used anymore, compiler service executes synchronously
  throw new AppError('Use submitCodeAndWait instead', 400)
}

export async function getSubmission(token: string): Promise<Judge0Result> {
  // Not used anymore, compiler service executes synchronously
  throw new AppError('Use submitCodeAndWait instead', 400)
  }

/**
 * Main execution function - uses unified Judge0 Cloud API for all languages
 * Now supports stdin for all languages (not just Python)
 */
export async function submitCodeAndWait(
  sourceCode: string,
  languageId: number,
  stdin?: string,
  expectedOutput?: string,
  cpuTimeLimit: number = 5
): Promise<Judge0Result> {
  try {
    // Use unified Judge0 Cloud API for all languages
    return await executeWithJudge0Cloud(sourceCode, languageId, stdin, expectedOutput, cpuTimeLimit)
  } catch (error) {
    logError('Code execution error', { error })
    // Re-throw AppError as-is, wrap others
    if (error instanceof AppError) {
      throw error
    }
    throw new AppError('Failed to execute code', 500)
  }
}

export function wrapCodeForExecution(
  sourceCode: string,
  language: string,
  stdin: string,
  selectedFunctionName?: string
): { wrappedCode: string; processedStdin: string } {
  // Harness disabled: passthrough code and stdin unchanged
  try {
    logInfo('[Judge0][Wrap] harness disabled; passing through code and stdin')
  } catch {}
  return { wrappedCode: sourceCode, processedStdin: stdin }
}

export function getLanguageId(language: string): number {
  const languageMap: Record<string, number> = {
    c: JUDGE0_LANGUAGES.C,
    python: JUDGE0_LANGUAGES.PYTHON,
    javascript: JUDGE0_LANGUAGES.JAVASCRIPT,
    java: JUDGE0_LANGUAGES.JAVA,
    cpp: JUDGE0_LANGUAGES.CPP,
    csharp: JUDGE0_LANGUAGES.CSHARP,
    php: JUDGE0_LANGUAGES.PHP,
    ruby: JUDGE0_LANGUAGES.RUBY,
    go: JUDGE0_LANGUAGES.GO,
    rust: JUDGE0_LANGUAGES.RUST,
    swift: JUDGE0_LANGUAGES.SWIFT,
  }

  const normalizedLanguage = language.toLowerCase()
  const languageId = languageMap[normalizedLanguage]
  
  if (!languageId) {
    throw new AppError(`Unsupported language: ${language}`, 400)
  }

  return languageId
}

export function isSubmissionSuccessful(result: Judge0Result): boolean {
  // Status ID 3 = Accepted (Judge0 standard)
  // Status ID 1 = In Queue (shouldn't happen with wait=true, but handle it)
  // Status ID 2 = Processing (shouldn't happen with wait=true, but handle it)
  return result.status.id === 3
}

export function getSubmissionScore(
  result: Judge0Result,
  expectedOutput?: string
): number {
  if (!isSubmissionSuccessful(result)) {
    return 0
  }

  if (expectedOutput && result.stdout) {
    // Compare with expected output
    const normalizedOutput = result.stdout.trim()
    const normalizedExpected = expectedOutput.trim()
    try {
      if (normalizedOutput !== normalizedExpected) {
        const outPrev = normalizedOutput.replace(/\s+/g, ' ').slice(0, 160)
        const expPrev = normalizedExpected.replace(/\s+/g, ' ').slice(0, 160)
        logInfo('[Judge0][Compare] MISMATCH', {
          outputPreview: `${outPrev}${normalizedOutput.length > 160 ? '…' : ''}`,
          expectedPreview: `${expPrev}${normalizedExpected.length > 160 ? '…' : ''}`,
        })
      } else {
        logInfo('[Judge0][Compare] Match with expected output')
      }
    } catch {}
    return normalizedOutput === normalizedExpected ? 1 : 0
  }

  // If no expected output, give full score for successful execution
  return 1
}
