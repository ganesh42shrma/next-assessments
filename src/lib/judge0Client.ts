import axios from 'axios'
import { JUDGE0_LANGUAGES } from '@/utils/constants'
import { AppError } from '@/utils/errorHandler'

// Compiler service base URL
const COMPILER_SERVICE_URL = process.env.COMPILER_SERVICE_URL || 'https://compiler.machinehack.com'

// Compiler service client
const compilerClient = axios.create({
  baseURL: COMPILER_SERVICE_URL,
  headers: {
    'Content-Type': 'application/json',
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
 * Execute Python code using Pyodide (handles both standard library and external libraries)
 */
async function executePythonWithPyodide(
  sourceCode: string,
  stdin?: string,
  expectedOutput?: string,
  timeAllowed: number = 5
): Promise<Judge0Result> {
  try {
    const response = await compilerClient.post('/', {
      sourceCode,
      testCase: stdin,
      expectedOutput,
      timeAllowed,
    })

    // Map Pyodide response to Judge0Result format
    return {
      status: {
        id: response.data.status?.id || (response.data.stdout ? 1 : 6),
        description: response.data.status?.description || 'Executed',
      },
      stdout: response.data.stdout || '',
      stderr: response.data.stderr || null,
      time: response.data.time?.toString() || '0',
      memory: response.data.memory?.toString() || '0',
    }
  } catch (error: any) {
    const details = error?.response?.data || error?.message || 'Unknown error'
    console.error('Pyodide execution error:', details)
    throw new AppError(`Failed to execute Python code: ${JSON.stringify(details)}`, 500)
  }
}

/**
 * Execute code using Judge0-CE endpoint (for all non-Python languages)
 * Note: stdin is NOT supported by Judge0-CE endpoint, so it's not included
 */
async function executeWithJudge0CE(
  sourceCode: string,
  languageId: number,
  expectedOutput?: string
): Promise<Judge0Result> {
  try {
    const response = await compilerClient.post('/judge0-ce', {
      source_code: sourceCode,
      language_id: languageId,
      expected_output: expectedOutput,
    })

    // Map response to Judge0Result format
    return {
      status: {
        id: response.data.status?.id || 6,
        description: response.data.status?.description || 'Unknown',
      },
      stdout: response.data.stdout || '',
      stderr: response.data.stderr || null,
      compile_output: response.data.compile_output || null,
      time: response.data.time?.toString() || '0',
      memory: response.data.memory?.toString() || '0',
    }
  } catch (error: any) {
    const details = error?.response?.data || error?.message || 'Unknown error'
    console.error('Judge0-CE execution error:', details)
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
 * Main execution function - routes to appropriate compiler service endpoint
 */
export async function submitCodeAndWait(
  sourceCode: string,
  languageId: number,
  stdin?: string,
  expectedOutput?: string
): Promise<Judge0Result> {
  try {
    // Python (language_id 71) → Use Pyodide endpoint (supports stdin via testCase)
    if (languageId === JUDGE0_LANGUAGES.PYTHON) {
      return await executePythonWithPyodide(sourceCode, stdin, expectedOutput)
    } else {
      // All other languages → Use Judge0-CE endpoint (no stdin support)
      return await executeWithJudge0CE(sourceCode, languageId, expectedOutput)
    }
  } catch (error) {
    console.error('Code execution error:', error)
    throw new AppError('Failed to execute code', 500)
  }
}

export function wrapCodeForExecution(
  sourceCode: string,
  language: string,
  stdin: string
): { wrappedCode: string; processedStdin: string } {
  // Universal default: pass code and stdin through unchanged.
  // If a question needs a harness, prepend it to sourceCode BEFORE calling this function.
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
  // Status ID 3 = Accepted (Judge0-CE), 1 = Accepted (Pyodide)
  return result.status.id === 3 || result.status.id === 1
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
    return normalizedOutput === normalizedExpected ? 1 : 0
  }

  // If no expected output, give full score for successful execution
  return 1
}
