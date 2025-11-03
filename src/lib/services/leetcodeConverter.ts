import { LeetCodeProblem } from './leetcodeService'
import { JUDGE0_LANGUAGES } from '@/utils/constants'

/**
 * Convert LeetCode problem to our Question model format
 * Keeps the problem exactly as-is from LeetCode
 */
export function convertLeetCodeToQuestion(
  leetcodeProblem: LeetCodeProblem,
  languagePreference: string[] = ['javascript', 'python']
) {
  // Extract difficulty
  const difficulty = leetcodeProblem.difficulty.toLowerCase()

  // Extract examples and format them
  const examples = leetcodeProblem.examples || []
  const exampleText = examples
    .map((ex, idx) => {
      let exampleStr = `Example ${idx + 1}:\n`
      if (ex.input) exampleStr += `Input: ${ex.input}\n`
      if (ex.output) exampleStr += `Output: ${ex.output}\n`
      if (ex.explanation) exampleStr += `Explanation: ${ex.explanation}\n`
      return exampleStr
    })
    .join('\n')

  // Format constraints
  const constraintsText = leetcodeProblem.constraints
    ? `Constraints:\n${leetcodeProblem.constraints.map((c) => `- ${c}`).join('\n')}`
    : ''

  // Build prompt from LeetCode content
  const prompt = `${
    leetcodeProblem.content || leetcodeProblem.title
  }\n\n${exampleText}\n\n${constraintsText}`

  // Extract code snippets for preferred languages
  const codeConfigs = languagePreference
    .map((lang) => {
      // Find matching code snippet
      const snippet = leetcodeProblem.codeSnippets?.find(
        (s) => s.langSlug === lang || s.lang === lang
      )

      if (!snippet) return null

      // Map LeetCode language to our language IDs
      const languageMap: Record<string, string> = {
        javascript: 'javascript',
        javascripttypescript: 'javascript',
        typescript: 'javascript',
        python: 'python',
        python3: 'python',
        java: 'java',
        cpp: 'cpp',
        c: 'c',
        csharp: 'csharp',
        php: 'php',
        ruby: 'ruby',
        go: 'go',
        rust: 'rust',
        swift: 'swift',
      }

      const mappedLang = languageMap[snippet.langSlug] || lang

      // Extract function signature from code snippet
      const functionMatch = snippet.code.match(/(function|def|public\s+\w+|\w+\s+\().*?\{|def\s+\w+\(/)
      const preCode = snippet.code || ''

      // Create test cases from examples
      const testCases = examples.map((ex, idx) => ({
        input: ex.input || '', // Keep as description of parameters
        expectedOutput: ex.output || '',
        isHidden: idx >= 2, // First 2 visible, rest hidden
      }))

      // If no examples, create a placeholder test case
      if (testCases.length === 0) {
        testCases.push({
          input: '',
          expectedOutput: '',
          isHidden: false,
        })
      }

      return {
        language: mappedLang,
        preCode,
        exampleInput: examples[0]?.input || '',
        exampleOutput: examples[0]?.output || '',
        testCases,
      }
    })
    .filter(Boolean) as Array<{
    language: string
    preCode: string
    exampleInput: string
    exampleOutput: string
    testCases: Array<{
      input: string
      expectedOutput: string
      isHidden: boolean
    }>
  }>

  // If no code snippets found, create a default config for JavaScript
  if (codeConfigs.length === 0) {
    codeConfigs.push({
      language: 'javascript',
      preCode: `function ${leetcodeProblem.titleSlug.replace(/-/g, '_')}() {\n    // Your implementation here\n}`,
      exampleInput: examples[0]?.input || '',
      exampleOutput: examples[0]?.output || '',
      testCases: examples.map((ex, idx) => ({
        input: ex.input || '',
        expectedOutput: ex.output || '',
        isHidden: idx >= 2,
      })),
    })
  }

  // Determine max score based on difficulty
  const maxScoreMap = {
    easy: 50,
    medium: 75,
    hard: 100,
  }
  const maxScore = maxScoreMap[difficulty as keyof typeof maxScoreMap] || 75

  return {
    title: leetcodeProblem.title,
    prompt,
    type: 'code' as const,
    maxScore,
    codeConfigs,
    answerKey: '', // LeetCode problems don't include solutions by default
    isLeetCodeImported: true,
    leetCodeTitleSlug: leetcodeProblem.titleSlug,
    // No rubric for imported problems - they stand on their own
    rubric: {
      keywords: leetcodeProblem.tags?.map((t) => t.name) || [],
      mustInclude: [],
      misconceptions: [],
    },
  }
}

