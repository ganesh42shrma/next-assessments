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
  // Auto-harness common patterns for direct /api/judge0/run calls when stdin provided
  const hasInput = typeof stdin === 'string' && stdin.trim().length > 0
  const lang = language.toLowerCase()

  if (!hasInput) {
    return { wrappedCode: sourceCode, processedStdin: stdin }
  }

  // Parse stdin into structured inputs
  let inputKind: 'nums_target' | 'array_only' | 'string_param' | 'two_params' | 'raw' = 'raw'
  let nums: number[] = []
  let target = 0
  let strs: string[] = []
  let strParam = ''
  let paramA: any = null
  let paramB: any = null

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
      }
    } catch {}
  }

  // Observability: log detected stdin shape and parsed params
  try {
    const preview = (stdin || '').replace(/\s+/g, ' ').slice(0, 120)
    console.log(`[Judge0][Wrap] lang=${lang} inputKind=${inputKind} stdinPreview="${preview}${stdin.length > 120 ? '…' : ''}"`)
    if (inputKind === 'two_params') {
      const aPrev = JSON.stringify(paramA).slice(0, 80)
      const bPrev = JSON.stringify(paramB).slice(0, 80)
      console.log(`[Judge0][Wrap] two_params a=${aPrev}${JSON.stringify(paramA).length > 80 ? '…' : ''} b=${bPrev}${JSON.stringify(paramB).length > 80 ? '…' : ''}`)
    }
    if (inputKind === 'nums_target') {
      console.log(`[Judge0][Wrap] nums_target nums.len=${nums.length} target=${target}`)
    }
    if (inputKind === 'array_only') {
      console.log(`[Judge0][Wrap] array_only arrType=${strs.length ? 'string[]' : 'number[]'} len=${strs.length || nums.length}`)
    }
  } catch {}

  // Heuristically detect function names
  const detectFnName = (code: string, langKey: string): string => {
    try {
      if (langKey === 'javascript') {
        // Try class method first
        const mMethod = code.match(/class\s+\w+\s*\{[\s\S]*?(\w+)\s*\([^)]*\)\s*\{/)
        if (mMethod && mMethod[1] && !['constructor'].includes(mMethod[1])) return mMethod[1]
        // Then standalone function
        const m = code.match(/function\s+([a-zA-Z0-9_]+)\s*\(/)
        if (m && m[1]) return m[1]
      }
      if (langKey === 'python') {
        // Prefer class Solution.method
        const mClass = code.match(/class\s+Solution[^{]*:[\s\S]*?def\s+([a-zA-Z0-9_]+)\s*\(/)
        if (mClass && mClass[1] && mClass[1] !== '__init__') return mClass[1]
        const mDef = code.match(/def\s+([a-zA-Z0-9_]+)\s*\(/)
        if (mDef && mDef[1]) return mDef[1]
      }
    } catch {}
    return 'solve'
  }

  if (lang === 'javascript') {
    const fnName = detectFnName(sourceCode, 'javascript')
    let harness = ''
    if (inputKind === 'nums_target') {
      harness = `\n;(() => {\n  const nums = ${JSON.stringify(nums)};\n  const target = ${JSON.stringify(target)};\n  let res;\n  try { const inst = new Solution(); res = inst.${fnName}(nums, target); } catch { try { res = ${fnName}(nums, target); } catch { res = null; } }\n  console.log(JSON.stringify(res === undefined ? null : res));\n})();\n`
    } else if (inputKind === 'array_only') {
      const arrJson = strs.length ? JSON.stringify(strs) : JSON.stringify(nums)
      harness = `\n;(() => {\n  const arr = ${arrJson};\n  let res;\n  try { const inst = new Solution(); res = inst.${fnName}(arr); } catch { try { res = ${fnName}(arr); } catch { res = null; } }\n  console.log(JSON.stringify(res === undefined ? null : res));\n})();\n`
    } else if (inputKind === 'two_params') {
      const aJson = JSON.stringify(paramA)
      const bJson = JSON.stringify(paramB)
      harness = `\n;(() => {\n  const a = ${aJson};\n  const b = ${bJson};\n  let res;\n  try { const inst = new Solution(); res = inst.${fnName}(a, b); } catch { try { res = ${fnName}(a, b); } catch { res = null; } }\n  console.log(JSON.stringify(res === undefined ? null : res));\n})();\n`
    } else if (inputKind === 'string_param') {
      harness = `\n;(() => {\n  const param = ${JSON.stringify(strParam)};\n  let res;\n  try { const inst = new Solution(); res = inst.${fnName}(param); } catch { try { res = ${fnName}(param); } catch { res = null; } }\n  console.log(JSON.stringify(res === undefined ? null : res));\n})();\n`
    } else {
      harness = `\n;(() => { try { let res; try { const inst = new Solution(); res = inst.${fnName}(); } catch { res = ${fnName}(); } console.log(JSON.stringify(res)); } catch(e){ console.log(''); } })();\n`
    }
    return { wrappedCode: `${sourceCode}\n${harness}`, processedStdin: '' }
  }

  if (lang === 'python') {
    const fnName = detectFnName(sourceCode, 'python')
    
    // Add typing imports if code uses type hints but doesn't import them
    let imports = ''
    const needsTyping = /\b(List|Dict|Set|Tuple|Optional|Union|Any)\[/.test(sourceCode)
    const hasTypingImport = /from typing import|import typing/.test(sourceCode)
    if (needsTyping && !hasTypingImport) {
      imports = 'from typing import List, Dict, Set, Tuple, Optional, Union, Any\n'
    }
    
    let harness = ''
    if (inputKind === 'nums_target') {
      harness = `\nif __name__ == "__main__":\n    import json\n    nums = ${JSON.stringify(nums)}\n    target = ${JSON.stringify(target)}\n    try:\n        try:\n            _sol = Solution()\n        except Exception:\n            _sol = None\n        if _sol is not None and hasattr(_sol, '${fnName}'):\n            res = getattr(_sol, '${fnName}')(nums, target)\n        else:\n            res = ${fnName}(nums, target)\n    except Exception:\n        res = None\n    print(json.dumps(res))\n`
    } else if (inputKind === 'array_only') {
      const arrJson = strs.length ? JSON.stringify(strs) : JSON.stringify(nums)
      harness = `\nif __name__ == "__main__":\n    import json\n    arr = ${arrJson}\n    try:\n        try:\n            _sol = Solution()\n        except Exception:\n            _sol = None\n        if _sol is not None and hasattr(_sol, '${fnName}'):\n            res = getattr(_sol, '${fnName}')(arr)\n        else:\n            res = ${fnName}(arr)\n    except Exception:\n        res = None\n    print(json.dumps(res))\n`
    } else if (inputKind === 'two_params') {
      const aJson = JSON.stringify(paramA)
      const bJson = JSON.stringify(paramB)
      harness = `\nif __name__ == "__main__":\n    import json\n    a = ${aJson}\n    b = ${bJson}\n    try:\n        try:\n            _sol = Solution()\n        except Exception:\n            _sol = None\n        if _sol is not None and hasattr(_sol, '${fnName}'):\n            res = getattr(_sol, '${fnName}')(a, b)\n        else:\n            res = ${fnName}(a, b)\n    except Exception:\n        res = None\n    print(json.dumps(res))\n`
    } else if (inputKind === 'string_param') {
      harness = `\nif __name__ == "__main__":\n    import json\n    param = ${JSON.stringify(strParam)}\n    try:\n        try:\n            _sol = Solution()\n        except Exception:\n            _sol = None\n        if _sol is not None and hasattr(_sol, '${fnName}'):\n            res = getattr(_sol, '${fnName}')(param)\n        else:\n            res = ${fnName}(param)\n    except Exception:\n        res = None\n    print(json.dumps(res))\n`
    } else {
      harness = `\nif __name__ == "__main__":\n    import json\n    try:\n        try:\n            _sol = Solution()\n        except Exception:\n            _sol = None\n        if _sol is not None and hasattr(_sol, '${fnName}'):\n            res = getattr(_sol, '${fnName}')()\n        else:\n            res = ${fnName}()\n    except Exception:\n        res = None\n    print(json.dumps(res))\n`
    }
    return { wrappedCode: `${imports}${sourceCode}\n${harness}`, processedStdin: '' }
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
    try {
      if (normalizedOutput !== normalizedExpected) {
        const outPrev = normalizedOutput.replace(/\s+/g, ' ').slice(0, 160)
        const expPrev = normalizedExpected.replace(/\s+/g, ' ').slice(0, 160)
        console.log(`[Judge0][Compare] MISMATCH: got="${outPrev}${normalizedOutput.length > 160 ? '…' : ''}" expected="${expPrev}${normalizedExpected.length > 160 ? '…' : ''}"`)
      } else {
        console.log('[Judge0][Compare] Match with expected output')
      }
    } catch {}
    return normalizedOutput === normalizedExpected ? 1 : 0
  }

  // If no expected output, give full score for successful execution
  return 1
}
