import { LeetCodeProblem } from './leetcodeService'
import { JUDGE0_LANGUAGES } from '@/utils/constants'
import { logInfo } from '@/lib/logging'

/**
 * Strip HTML tags and convert HTML entities to plain text
 * Server-side compatible version
 */
function stripHtml(html: string): string {
  if (!html) return ''
  
  let decoded = html

  // First, decode HTML entities (common ones)
  const entityMap: Record<string, string> = {
    '&nbsp;': ' ',
    '&quot;': '"',
    '&amp;': '&',
    '&lt;': '<',
    '&gt;': '>',
    '&apos;': "'",
    '&#39;': "'",
    '&#x27;': "'",
    '&#x2F;': '/',
    '&#x60;': '`',
    '&#x3D;': '=',
  }

  // Replace HTML entities
  for (const [entity, replacement] of Object.entries(entityMap)) {
    decoded = decoded.replace(new RegExp(entity, 'gi'), replacement)
  }

  // Replace common HTML tags with newlines or remove them
  // Handle <pre> blocks specially to preserve formatting
  decoded = decoded
    .replace(/<pre[^>]*>/gi, '\n')
    .replace(/<\/pre>/gi, '\n')
    // Handle paragraphs - add spacing
    .replace(/<p[^>]*>/gi, '\n')
    .replace(/<\/p>/gi, '\n')
    // Remove formatting tags but keep content
    .replace(/<strong[^>]*>/gi, '')
    .replace(/<\/strong>/gi, '')
    .replace(/<b[^>]*>/gi, '')
    .replace(/<\/b>/gi, '')
    .replace(/<em[^>]*>/gi, '')
    .replace(/<\/em>/gi, '')
    .replace(/<i[^>]*>/gi, '')
    .replace(/<\/i>/gi, '')
    // Convert code tags to backticks
    .replace(/<code[^>]*>/gi, '`')
    .replace(/<\/code>/gi, '`')
    // Handle lists
    .replace(/<ul[^>]*>/gi, '\n')
    .replace(/<\/ul>/gi, '\n')
    .replace(/<ol[^>]*>/gi, '\n')
    .replace(/<\/ol>/gi, '\n')
    .replace(/<li[^>]*>/gi, '  • ')
    .replace(/<\/li>/gi, '\n')
    // Handle breaks and divs
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<div[^>]*>/gi, '\n')
    .replace(/<\/div>/gi, '')
    .replace(/<span[^>]*>/gi, '')
    .replace(/<\/span>/gi, '')
    // Handle headings
    .replace(/<h[1-6][^>]*>/gi, '\n\n')
    .replace(/<\/h[1-6]>/gi, '\n')
    // Remove any remaining HTML tags
    .replace(/<[^>]+>/g, '')
  
  // Decode numeric HTML entities (&#123; or &#x7B;)
  decoded = decoded.replace(/&#(\d+);/g, (_, dec) => String.fromCharCode(parseInt(dec, 10)))
  decoded = decoded.replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)))
  
  // Clean up excessive newlines and whitespace
  decoded = decoded
    .replace(/\n{3,}/g, '\n\n')
    .replace(/[ \t]+/g, ' ') // Multiple spaces to single space
    .replace(/ +/g, ' ') // Extra spaces
    .trim()

  return decoded
}

/**
 * Convert LeetCode problem to our Question model format
 * Strips HTML and formats content as plain text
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

  // Strip HTML from LeetCode content
  const contentText = leetcodeProblem.content 
    ? stripHtml(leetcodeProblem.content)
    : leetcodeProblem.title
  
  // Build formatted prompt with proper sections
  const sections = [contentText]
  
  if (exampleText) {
    sections.push(exampleText)
  }
  
  if (constraintsText) {
    sections.push(constraintsText)
  }
  
  const prompt = sections.filter(Boolean).join('\n\n').trim()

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

  // Observability: log how fields were converted and test cases derived
  try {
    const langs = codeConfigs.map((c) => c.language).join(', ')
    logInfo('[MCP][Convert] Problem conversion summary', {
      slug: leetcodeProblem.titleSlug,
      languages: langs,
      exampleCount: examples.length,
    })
    codeConfigs.forEach((cfg) => {
      const preview = (cfg.testCases || [])
        .slice(0, 3)
        .map((t) => `(${(t.input || '').replace(/\s+/g, ' ').slice(0, 40)}) -> ${(t.expectedOutput || '').replace(/\s+/g, ' ').slice(0, 40)}`)
      logInfo('[MCP][Convert] Language test case preview', {
        language: cfg.language,
        testCaseCount: cfg.testCases.length,
        preview: preview.join(' | '),
      })
    })
  } catch {}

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

