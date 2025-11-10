import axios from 'axios'
import { JUDGE0_LANGUAGES } from '@/utils/constants'
import { AppError } from '@/utils/errorHandler'
import { buildHarnessJS } from '@/lib/harness/javascript'
import { buildHarnessPy } from '@/lib/harness/python'
import { buildHarnessJava } from '@/lib/harness/java'
import { buildHarnessCpp } from '@/lib/harness/cpp'
import { buildHarnessC } from '@/lib/harness/c'
import { buildHarnessGo } from '@/lib/harness/go'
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
  // Auto-harness common patterns for direct /api/judge0/run calls when stdin provided
  const hasInput = typeof stdin === 'string' && stdin.trim().length > 0
  const lang = language.toLowerCase()

  if (!hasInput) {
    return { wrappedCode: sourceCode, processedStdin: stdin }
  }

  // Parse stdin into structured inputs
  let inputKind: 'nums_target' | 'array_only' | 'string_param' | 'two_params' | 'tree' | 'graph' | 'oop' | 'raw' = 'raw'
  let nums: number[] = []
  let target = 0
  let strs: string[] = []
  let strParam = ''
  let paramA: any = null
  let paramB: any = null
  let treeObj: any = null
  let graphObj: any = null
  let oopSpec: { className?: string; ctorArgs?: any[]; method?: string; args?: any[] } | null = null

  // A) nums/target pattern: "nums = [...], target = X" or "[...], X"
  const numsMatch = stdin.match(/\[(.*?)\]/i)
  const targetMatch = stdin.match(/target\s*=\s*(-?\d+)|,\s*(-?\d+)\s*$/i)
  if (numsMatch && (targetMatch || /,\s*-?\d+\s*$/.test(stdin))) {
    nums = numsMatch[1]
      .split(',')
      .map((s) => Number(String(s).trim()))
      .filter((n) => !Number.isNaN(n))
    target = targetMatch ? Number((targetMatch[1] || targetMatch[2])) : 0
    inputKind = 'nums_target'
  } else {
    // B) Try JSON array (e.g., ["flower","flow","flight"]) or numeric array
    try {
      const parsed = JSON.parse(stdin)
      if (Array.isArray(parsed)) {
        // Detect two-parameter inputs: [[...], [...]] or [val1, val2]
        if (parsed.length === 2) {
          paramA = parsed[0]
          paramB = parsed[1]
          inputKind = 'two_params'
        } else if (parsed.every((x) => typeof x === 'string')) {
          strs = parsed as string[]
          inputKind = 'array_only'
        } else if (parsed.every((x) => typeof x === 'number')) {
          nums = parsed as number[]
          inputKind = 'array_only'
        }
      } else if (typeof parsed === 'string') {
        // C) Single string parameter like "23" or "babad"
        strParam = parsed
        inputKind = 'string_param'
      } else if (parsed && typeof parsed === 'object') {
        // Object schema based inputs for advanced kinds
        if (Array.isArray((parsed as any).tree)) {
          treeObj = { tree: (parsed as any).tree }
          inputKind = 'tree'
        } else if ((parsed as any).graph || (parsed as any).edges || (parsed as any).adj) {
          const n = typeof (parsed as any).n === 'number' ? (parsed as any).n : null
          const edges = Array.isArray((parsed as any).edges) ? (parsed as any).edges : []
          const adj = Array.isArray((parsed as any).adj) ? (parsed as any).adj : null
          graphObj = { n, edges, adj }
          inputKind = 'graph'
        } else if ((parsed as any).oop || (parsed as any).className || (parsed as any).method) {
          const spec = (parsed as any).oop || parsed
          oopSpec = {
            className: spec.className || 'Solution',
            ctorArgs: Array.isArray(spec.ctorArgs) ? spec.ctorArgs : [],
            method: spec.method,
            args: Array.isArray(spec.args) ? spec.args : [],
          }
          inputKind = 'oop'
        }
      }
    } catch {}

    // D) Heuristic: two arrays separated by a comma without outer brackets → treat as two_params
    try {
      const m = stdin.match(/^\s*(\[.*\])\s*,\s*(\[.*\])\s*$/s)
      if (m && m[1] && m[2]) {
        const aTry = JSON.parse(m[1])
        const bTry = JSON.parse(m[2])
        paramA = aTry
        paramB = bTry
        inputKind = 'two_params'
      }
    } catch {}
  }

  // Observability: log detected stdin shape and parsed params
  try {
    const preview = (stdin || '').replace(/\s+/g, ' ').slice(0, 120)
    logInfo('[Judge0][Wrap] detected input', {
      language: lang,
      inputKind,
      stdinPreview: `${preview}${stdin.length > 120 ? '…' : ''}`,
    })
    if (inputKind === 'two_params') {
      const aPrev = JSON.stringify(paramA).slice(0, 80)
      const bPrev = JSON.stringify(paramB).slice(0, 80)
      logInfo('[Judge0][Wrap] two_params payload', {
        paramAPreview: `${aPrev}${JSON.stringify(paramA).length > 80 ? '…' : ''}`,
        paramBPreview: `${bPrev}${JSON.stringify(paramB).length > 80 ? '…' : ''}`,
      })
    }
    if (inputKind === 'nums_target') {
      logInfo('[Judge0][Wrap] nums_target payload', {
        numsLength: nums.length,
        target,
      })
    }
    if (inputKind === 'array_only') {
      logInfo('[Judge0][Wrap] array_only payload', {
        arrayType: strs.length ? 'string[]' : 'number[]',
        length: strs.length || nums.length,
      })
    }
  } catch {}

  // Heuristically detect function names
  const detectFnName = (code: string, langKey: string): string => {
    try {
      if (langKey === 'javascript') {
        // Prefer canonical LeetCode method names when present
        const preferredNames = ['addTwoNumbers', 'twoSum', 'longestPalindrome', 'reverseList']
        const hasPreferredInClass = (name: string) => new RegExp(`class\\s+Solution[\\s\\S]*?\\b${name}\\s*\\(`).test(code)
        const hasPreferredStandalone = (name: string) => new RegExp(`function\\s+${name}\\s*\\(`).test(code)
        for (const name of preferredNames) {
          if (hasPreferredInClass(name) || hasPreferredStandalone(name)) return name
        }
        // Try class method first
        const mMethod = code.match(/class\s+\w+\s*\{[\s\S]*?(\w+)\s*\([^)]*\)\s*\{/)
        if (mMethod && mMethod[1] && !['constructor'].includes(mMethod[1])) return mMethod[1]
        // Then standalone function
        const m = code.match(/function\s+([a-zA-Z0-9_]+)\s*\(/)
        if (m && m[1]) return m[1]
      }
      if (langKey === 'python') {
        // Prefer canonical names if present under class Solution
        const preferredNames = ['addTwoNumbers', 'twoSum', 'longestPalindrome', 'reverseList']
        for (const name of preferredNames) {
          const re = new RegExp(`class\\s+Solution[^{}]*:[\\s\\S]*?def\\s+${name}\\s*\\(`)
          if (re.test(code)) return name
        }
        // Prefer class Solution.method
        const mClass = code.match(/class\s+Solution[^\{]*:[\s\S]*?def\s+([a-zA-Z0-9_]+)\s*\(/)
        if (mClass && mClass[1] && mClass[1] !== '__init__') return mClass[1]
        const mDef = code.match(/def\s+([a-zA-Z0-9_]+)\s*\(/)
        if (mDef && mDef[1]) return mDef[1]
      }
      if (langKey === 'java') {
        // Java: public int[] methodName(int[] nums, int target)
        const preferredNames = ['addTwoNumbers', 'twoSum', 'longestPalindrome', 'reverseList']
        for (const name of preferredNames) {
          const re = new RegExp(`public\\s+\\w+\\s+${name}\\s*\\(`)
          if (re.test(code)) return name
        }
        // Try class Solution methods
        const mMethod = code.match(/public\s+\w+\s+([a-zA-Z0-9_]+)\s*\([^)]*\)/)
        if (mMethod && mMethod[1]) return mMethod[1]
        // Try standalone methods
        const m = code.match(/(?:public\s+)?(?:static\s+)?\w+\s+([a-zA-Z0-9_]+)\s*\(/)
        if (m && m[1]) return m[1]
      }
      if (langKey === 'cpp' || langKey === 'c++') {
        // C++: public: vector<int> methodName(vector<int>& nums)
        const preferredNames = ['addTwoNumbers', 'twoSum', 'longestPalindrome', 'reverseList']
        for (const name of preferredNames) {
          const re = new RegExp(`(?:public:)?\\s*\\w+\\s+${name}\\s*\\(`)
          if (re.test(code)) return name
        }
        // Try class Solution methods
        const mMethod = code.match(/public:\s*\w+\s+([a-zA-Z0-9_]+)\s*\([^)]*\)/)
        if (mMethod && mMethod[1]) return mMethod[1]
        // Try standalone functions
        const m = code.match(/\w+\s+([a-zA-Z0-9_]+)\s*\([^)]*\)\s*\{/)
        if (m && m[1] && !['main', 'if', 'for', 'while'].includes(m[1])) return m[1]
      }
      if (langKey === 'c') {
        // C: int* functionName(int* nums, int numsSize, int target, int* returnSize)
        const preferredNames = ['twoSum', 'addTwoNumbers']
        for (const name of preferredNames) {
          const re = new RegExp(`(?:int|void|char|\\w+\\*)\\s+\\*?${name}\\s*\\(`)
          if (re.test(code)) return name
        }
        // Try function definitions
        const m = code.match(/(?:int|void|char|\w+\*)\s+\*?([a-zA-Z0-9_]+)\s*\(/)
        if (m && m[1] && !['main'].includes(m[1])) return m[1]
      }
      if (langKey === 'go') {
        // Go: func (s *Solution) methodName(nums []int, target int) []int
        const preferredNames = ['addTwoNumbers', 'twoSum', 'longestPalindrome', 'reverseList']
        for (const name of preferredNames) {
          const re = new RegExp(`func\\s+(?:\\([^)]*\\)\\s+)?${name}\\s*\\(`)
          if (re.test(code)) return name
        }
        // Try method on Solution
        const mMethod = code.match(/func\s+\([^)]*\)\s+([a-zA-Z0-9_]+)\s*\(/)
        if (mMethod && mMethod[1]) return mMethod[1]
        // Try standalone function
        const m = code.match(/func\s+([a-zA-Z0-9_]+)\s*\(/)
        if (m && m[1] && !['main'].includes(m[1])) return m[1]
      }
    } catch {}
    return 'solve'
  }

  // Extract candidate function names with arity information
  const getCandidatesByArity = (code: string, langKey: string, expectedArity: number): string[] => {
    const candidates: Array<{ name: string; score: number }> = []
    try {
      if (langKey === 'javascript') {
        // class Solution methods
        const classBodyMatch = code.match(/class\s+Solution\s*\{([\s\S]*?)\}/)
        if (classBodyMatch) {
          const body = classBodyMatch[1]
          const methodRegex = /(\w+)\s*\(([^)]*)\)\s*\{/g
          let mm
          while ((mm = methodRegex.exec(body)) !== null) {
            const name = mm[1]
            if (name === 'constructor') continue
            const params = (mm[2] || '').split(',').map(s => s.trim()).filter(Boolean)
            const arity = params.length
            const score = Math.abs(arity - expectedArity)
            candidates.push({ name, score })
          }
        }
        // standalone functions
        const funcRegex = /function\s+([a-zA-Z0-9_]+)\s*\(([^)]*)\)\s*\{/g
        let fm
        while ((fm = funcRegex.exec(code)) !== null) {
          const name = fm[1]
          const params = (fm[2] || '').split(',').map(s => s.trim()).filter(Boolean)
          const arity = params.length
          const score = Math.abs(arity - expectedArity) + 0.5 // deprioritize standalone slightly
          candidates.push({ name, score })
        }
      } else if (langKey === 'python') {
        // class Solution methods
        const classMatch = code.match(/class\s+Solution[^:]*:\s*([\s\S]*)/)
        if (classMatch) {
          const body = classMatch[1]
          const defRegex = /def\s+([a-zA-Z0-9_]+)\s*\(([^)]*)\)\s*:/g
          let dm
          while ((dm = defRegex.exec(body)) !== null) {
            const name = dm[1]
            if (name === '__init__') continue
            const params = (dm[2] || '').split(',').map(s => s.trim()).filter(Boolean)
            // discount self
            const arity = Math.max(0, params.filter(p => p !== 'self').length)
            const score = Math.abs(arity - expectedArity)
            candidates.push({ name, score })
          }
        }
        // top-level defs
        const topDefRegex = /def\s+([a-zA-Z0-9_]+)\s*\(([^)]*)\)\s*:/g
        let tm
        while ((tm = topDefRegex.exec(code)) !== null) {
          const name = tm[1]
          const params = (tm[2] || '').split(',').map(s => s.trim()).filter(Boolean)
          const arity = params.length
          const score = Math.abs(arity - expectedArity) + 0.5
          candidates.push({ name, score })
        }
      } else if (langKey === 'java') {
        // class Solution methods
        const classMatch = code.match(/class\s+Solution\s*\{([\s\S]*?)\}/)
        if (classMatch) {
          const body = classMatch[1]
          const methodRegex = /public\s+\w+\s+([a-zA-Z0-9_]+)\s*\(([^)]*)\)/g
          let mm
          while ((mm = methodRegex.exec(body)) !== null) {
            const name = mm[1]
            const params = (mm[2] || '').split(',').map(s => s.trim()).filter(Boolean)
            const arity = params.length
            const score = Math.abs(arity - expectedArity)
            candidates.push({ name, score })
          }
        }
      } else if (langKey === 'cpp' || langKey === 'c++') {
        // class Solution methods
        const classMatch = code.match(/class\s+Solution\s*\{[\s\S]*?public:([\s\S]*?)\}/)
        if (classMatch) {
          const body = classMatch[1]
          const methodRegex = /\w+\s+([a-zA-Z0-9_]+)\s*\(([^)]*)\)/g
          let mm
          while ((mm = methodRegex.exec(body)) !== null) {
            const name = mm[1]
            const params = (mm[2] || '').split(',').map(s => s.trim()).filter(Boolean)
            const arity = params.length
            const score = Math.abs(arity - expectedArity)
            candidates.push({ name, score })
          }
        }
        // standalone functions
        const funcRegex = /\w+\s+([a-zA-Z0-9_]+)\s*\(([^)]*)\)\s*\{/g
        let fm
        while ((fm = funcRegex.exec(code)) !== null) {
          const name = fm[1]
          if (['main', 'if', 'for', 'while', 'switch'].includes(name)) continue
          const params = (fm[2] || '').split(',').map(s => s.trim()).filter(Boolean)
          const arity = params.length
          const score = Math.abs(arity - expectedArity) + 0.5
          candidates.push({ name, score })
        }
      } else if (langKey === 'c') {
        // C functions: int* functionName(int* nums, int numsSize, int target, int* returnSize)
        const funcRegex = /(?:int|void|char|\w+\*)\s+\*?([a-zA-Z0-9_]+)\s*\(([^)]*)\)/g
        let fm
        while ((fm = funcRegex.exec(code)) !== null) {
          const name = fm[1]
          if (['main'].includes(name)) continue
          const params = (fm[2] || '').split(',').map(s => s.trim()).filter(Boolean)
          // C often has returnSize parameter, discount it
          const arity = Math.max(0, params.length - (params.some(p => p.includes('returnSize')) ? 1 : 0))
          const score = Math.abs(arity - expectedArity)
          candidates.push({ name, score })
        }
      } else if (langKey === 'go') {
        // Go methods: func (s *Solution) methodName(nums []int, target int) []int
        const methodRegex = /func\s+\([^)]*\)\s+([a-zA-Z0-9_]+)\s*\(([^)]*)\)/g
        let mm
        while ((mm = methodRegex.exec(code)) !== null) {
          const name = mm[1]
          const params = (mm[2] || '').split(',').map(s => s.trim()).filter(Boolean)
          const arity = params.length
          const score = Math.abs(arity - expectedArity)
          candidates.push({ name, score })
        }
        // Go standalone functions
        const funcRegex = /func\s+([a-zA-Z0-9_]+)\s*\(([^)]*)\)/g
        let fm
        while ((fm = funcRegex.exec(code)) !== null) {
          const name = fm[1]
          if (['main'].includes(name)) continue
          const params = (fm[2] || '').split(',').map(s => s.trim()).filter(Boolean)
          const arity = params.length
          const score = Math.abs(arity - expectedArity) + 0.5
          candidates.push({ name, score })
        }
      }
    } catch {}
    // unique by name, sorted by score asc
    const uniq = new Map<string, number>()
    for (const c of candidates) {
      if (!uniq.has(c.name) || (uniq.get(c.name)! > c.score)) uniq.set(c.name, c.score)
    }
    return Array.from(uniq.entries()).sort((a, b) => a[1] - b[1]).map(e => e[0])
  }

  if (lang === 'javascript') {
    const expectedArity = inputKind === 'two_params' || inputKind === 'nums_target' ? 2 : (inputKind === 'array_only' || inputKind === 'string_param') ? 1 : 0
    const autoCandidates = getCandidatesByArity(sourceCode, 'javascript', expectedArity)
    const candidates = Array.from(new Set([selectedFunctionName, ...autoCandidates].filter(Boolean))) as string[]
    const fnName = candidates[0] || detectFnName(sourceCode, 'javascript')
    let harness = ''
    if (inputKind === 'nums_target') {
      harness = buildHarnessJS('nums_target', { nums, target }, candidates, fnName)
    } else if (inputKind === 'array_only') {
      const arr = strs.length ? strs : nums
      harness = buildHarnessJS('array_only', { arr }, candidates, fnName)
    } else if (inputKind === 'two_params') {
      harness = buildHarnessJS('two_params', { a: paramA, b: paramB }, candidates, fnName)
    } else if (inputKind === 'string_param') {
      harness = buildHarnessJS('string_param', { str: strParam }, candidates, fnName)
    } else if (inputKind === 'tree') {
      harness = buildHarnessJS('tree', { tree: treeObj?.tree }, candidates, fnName)
    } else if (inputKind === 'graph') {
      harness = buildHarnessJS('graph', { graph: graphObj || {} } as any, candidates, fnName)
    } else if (inputKind === 'oop') {
      harness = buildHarnessJS('oop', { oop: oopSpec || {} } as any, candidates, fnName)
    } else {
      harness = buildHarnessJS('raw', {}, candidates, fnName)
    }
    return { wrappedCode: `${sourceCode}\n${harness}`, processedStdin: '' }
  }

  if (lang === 'python') {
    const expectedArity = inputKind === 'two_params' || inputKind === 'nums_target' ? 2 : (inputKind === 'array_only' || inputKind === 'string_param') ? 1 : 0
    const autoCandidates = getCandidatesByArity(sourceCode, 'python', expectedArity)
    const candidates = Array.from(new Set([selectedFunctionName, ...autoCandidates].filter(Boolean))) as string[]
    const fnName = candidates[0] || detectFnName(sourceCode, 'python')
    
    // Add typing imports if code uses type hints but doesn't import them
    const needsTyping = /\b(List|Dict|Set|Tuple|Optional|Union|Any)\[/.test(sourceCode)
    const hasTypingImport = /from typing import|import typing/.test(sourceCode)
    const addTyping = needsTyping && !hasTypingImport
    let harness = ''
    if (inputKind === 'nums_target') {
      harness = buildHarnessPy('nums_target', { nums, target }, candidates, fnName, addTyping)
    } else if (inputKind === 'array_only') {
      const arr = strs.length ? strs : nums
      harness = buildHarnessPy('array_only', { arr }, candidates, fnName, addTyping)
    } else if (inputKind === 'two_params') {
      harness = buildHarnessPy('two_params', { a: paramA, b: paramB }, candidates, fnName, addTyping)
    } else if (inputKind === 'string_param') {
      harness = buildHarnessPy('string_param', { str: strParam }, candidates, fnName, addTyping)
    } else if (inputKind === 'tree') {
      harness = buildHarnessPy('tree', { tree: treeObj?.tree }, candidates, fnName, addTyping)
    } else if (inputKind === 'graph') {
      harness = buildHarnessPy('graph', { graph: graphObj || {} } as any, candidates, fnName, addTyping)
    } else if (inputKind === 'oop') {
      harness = buildHarnessPy('oop', { oop: oopSpec || {} } as any, candidates, fnName, addTyping)
    } else {
      harness = buildHarnessPy('raw', {}, candidates, fnName, addTyping)
    }
    return { wrappedCode: `${sourceCode}\n${harness}`, processedStdin: '' }
  }

  if (lang === 'java') {
    const expectedArity = inputKind === 'two_params' || inputKind === 'nums_target' ? 2 : (inputKind === 'array_only' || inputKind === 'string_param') ? 1 : 0
    const autoCandidates = getCandidatesByArity(sourceCode, 'java', expectedArity)
    const candidates = Array.from(new Set([selectedFunctionName, ...autoCandidates].filter(Boolean))) as string[]
    const fnName = candidates[0] || detectFnName(sourceCode, 'java')
    let harness = ''
    if (inputKind === 'nums_target') {
      harness = buildHarnessJava('nums_target', { nums, target }, candidates, fnName)
    } else if (inputKind === 'array_only') {
      const arr = strs.length ? strs : nums
      harness = buildHarnessJava('array_only', { arr }, candidates, fnName)
    } else if (inputKind === 'two_params') {
      harness = buildHarnessJava('two_params', { a: paramA, b: paramB }, candidates, fnName)
    } else if (inputKind === 'string_param') {
      harness = buildHarnessJava('string_param', { str: strParam }, candidates, fnName)
    } else if (inputKind === 'tree') {
      harness = buildHarnessJava('tree', { tree: treeObj?.tree }, candidates, fnName)
    } else if (inputKind === 'graph') {
      harness = buildHarnessJava('graph', { graph: graphObj || {} } as any, candidates, fnName)
    } else if (inputKind === 'oop') {
      harness = buildHarnessJava('oop', { oop: oopSpec || {} } as any, candidates, fnName)
    } else {
      harness = buildHarnessJava('raw', {}, candidates, fnName)
    }
    return { wrappedCode: `${sourceCode}\n${harness}`, processedStdin: '' }
  }

  if (lang === 'cpp' || lang === 'c++') {
    const expectedArity = inputKind === 'two_params' || inputKind === 'nums_target' ? 2 : (inputKind === 'array_only' || inputKind === 'string_param') ? 1 : 0
    const autoCandidates = getCandidatesByArity(sourceCode, 'cpp', expectedArity)
    const candidates = Array.from(new Set([selectedFunctionName, ...autoCandidates].filter(Boolean))) as string[]
    const fnName = candidates[0] || detectFnName(sourceCode, 'cpp')
    let harness = ''
    if (inputKind === 'nums_target') {
      harness = buildHarnessCpp('nums_target', { nums, target }, candidates, fnName)
    } else if (inputKind === 'array_only') {
      const arr = strs.length ? strs : nums
      harness = buildHarnessCpp('array_only', { arr }, candidates, fnName)
    } else if (inputKind === 'two_params') {
      harness = buildHarnessCpp('two_params', { a: paramA, b: paramB }, candidates, fnName)
    } else if (inputKind === 'string_param') {
      harness = buildHarnessCpp('string_param', { str: strParam }, candidates, fnName)
    } else if (inputKind === 'tree') {
      harness = buildHarnessCpp('tree', { tree: treeObj?.tree }, candidates, fnName)
    } else if (inputKind === 'graph') {
      harness = buildHarnessCpp('graph', { graph: graphObj || {} } as any, candidates, fnName)
    } else if (inputKind === 'oop') {
      harness = buildHarnessCpp('oop', { oop: oopSpec || {} } as any, candidates, fnName)
    } else {
      harness = buildHarnessCpp('raw', {}, candidates, fnName)
    }
    return { wrappedCode: `${sourceCode}\n${harness}`, processedStdin: '' }
  }

  if (lang === 'c') {
    const expectedArity = inputKind === 'two_params' || inputKind === 'nums_target' ? 2 : (inputKind === 'array_only' || inputKind === 'string_param') ? 1 : 0
    const autoCandidates = getCandidatesByArity(sourceCode, 'c', expectedArity)
    const candidates = Array.from(new Set([selectedFunctionName, ...autoCandidates].filter(Boolean))) as string[]
    const fnName = candidates[0] || detectFnName(sourceCode, 'c')
    let harness = ''
    if (inputKind === 'nums_target') {
      harness = buildHarnessC('nums_target', { nums, target }, candidates, fnName)
    } else if (inputKind === 'array_only') {
      const arr = strs.length ? strs : nums
      harness = buildHarnessC('array_only', { arr }, candidates, fnName)
    } else if (inputKind === 'two_params') {
      harness = buildHarnessC('two_params', { a: paramA, b: paramB }, candidates, fnName)
    } else if (inputKind === 'string_param') {
      harness = buildHarnessC('string_param', { str: strParam }, candidates, fnName)
    } else if (inputKind === 'tree') {
      harness = buildHarnessC('tree', { tree: treeObj?.tree }, candidates, fnName)
    } else if (inputKind === 'graph') {
      harness = buildHarnessC('graph', { graph: graphObj || {} } as any, candidates, fnName)
    } else if (inputKind === 'oop') {
      harness = buildHarnessC('oop', { oop: oopSpec || {} } as any, candidates, fnName)
    } else {
      harness = buildHarnessC('raw', {}, candidates, fnName)
    }
    return { wrappedCode: `${sourceCode}\n${harness}`, processedStdin: '' }
  }

  if (lang === 'go') {
    const expectedArity = inputKind === 'two_params' || inputKind === 'nums_target' ? 2 : (inputKind === 'array_only' || inputKind === 'string_param') ? 1 : 0
    const autoCandidates = getCandidatesByArity(sourceCode, 'go', expectedArity)
    const candidates = Array.from(new Set([selectedFunctionName, ...autoCandidates].filter(Boolean))) as string[]
    const fnName = candidates[0] || detectFnName(sourceCode, 'go')
    let harness = ''
    if (inputKind === 'nums_target') {
      harness = buildHarnessGo('nums_target', { nums, target }, candidates, fnName)
    } else if (inputKind === 'array_only') {
      const arr = strs.length ? strs : nums
      harness = buildHarnessGo('array_only', { arr }, candidates, fnName)
    } else if (inputKind === 'two_params') {
      harness = buildHarnessGo('two_params', { a: paramA, b: paramB }, candidates, fnName)
    } else if (inputKind === 'string_param') {
      harness = buildHarnessGo('string_param', { str: strParam }, candidates, fnName)
    } else if (inputKind === 'tree') {
      harness = buildHarnessGo('tree', { tree: treeObj?.tree }, candidates, fnName)
    } else if (inputKind === 'graph') {
      harness = buildHarnessGo('graph', { graph: graphObj || {} } as any, candidates, fnName)
    } else if (inputKind === 'oop') {
      harness = buildHarnessGo('oop', { oop: oopSpec || {} } as any, candidates, fnName)
    } else {
      harness = buildHarnessGo('raw', {}, candidates, fnName)
    }
    return { wrappedCode: `${sourceCode}\n${harness}`, processedStdin: '' }
  }

  // Default: no wrapping for other languages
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
