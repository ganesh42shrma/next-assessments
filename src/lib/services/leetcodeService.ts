// Import from the internal service file
import { LeetCodeService } from '@mcpfun/mcp-server-leetcode/dist/services/leetcode-service.js'

// Initialize LeetCode service
const leetcodeService = new LeetCodeService()

export interface LeetCodeSearchParams {
  difficulty?: 'EASY' | 'MEDIUM' | 'HARD'
  tags?: string[]
  limit?: number
  skip?: number
}

export interface LeetCodeProblem {
  title: string
  titleSlug: string
  content?: string
  difficulty: 'Easy' | 'Medium' | 'Hard'
  tags?: Array<{ name: string; slug: string }>
  examples?: Array<{ input: string; output: string; explanation?: string }>
  constraints?: string[]
  codeSnippets?: Array<{
    lang: string
    langSlug: string
    code: string
  }>
}

/**
 * Search LeetCode problems by criteria
 */
export async function searchLeetCodeProblems(params: LeetCodeSearchParams) {
  try {
    const result = await leetcodeService.searchProblems(
      params.tags?.join('+'), // tags as string (or undefined)
      params.difficulty, // EASY, MEDIUM, HARD or undefined
      params.limit || 20,
      params.skip || 0
    )
    
    // Handle LeetCode GraphQL response format
    // Response structure: { problemsetQuestionList: { questions: [...], total: number } }
    if (result?.problemsetQuestionList?.questions) {
      return result.problemsetQuestionList.questions.map((q: any) => ({
        title: q.title,
        titleSlug: q.titleSlug,
        difficulty: q.difficulty,
        tags: q.topicTags?.map((tag: any) => ({ name: tag.name, slug: tag.slug })) || [],
        acRate: q.acRate,
        frontendQuestionId: q.frontendQuestionId,
        paidOnly: q.paidOnly,
      }))
    }
    
    // Fallback: return as-is if format is different
    return Array.isArray(result) ? result : []
  } catch (error) {
    console.error('Error searching LeetCode problems:', error)
    throw new Error('Failed to search LeetCode problems')
  }
}

/**
 * Get a specific LeetCode problem by title slug
 */
export async function getLeetCodeProblem(titleSlug: string): Promise<LeetCodeProblem> {
  try {
    const result = await leetcodeService.fetchProblem(titleSlug)
    
    // Handle LeetCode GraphQL response format
    // Response structure: { question: { ... } }
    const question = result?.question || result
    
    if (!question) {
      throw new Error('Problem not found')
    }

    // Observability: log core MCP fields to help debug imports
    try {
      console.log(`[MCP][Import] Fetch problem slug="${titleSlug}" title="${question.title}" difficulty=${question.difficulty}`)
      const snips = Array.isArray(question.codeSnippets) ? question.codeSnippets.map((s: any) => s?.langSlug || s?.lang).filter(Boolean) : []
      console.log(`[MCP][Import] Available code snippets: ${snips.join(', ') || 'none'}`)
      if (typeof question.exampleTestcases === 'string') {
        const linesPreview = question.exampleTestcases.split('\n').slice(0, 6)
        console.log(`[MCP][Import] exampleTestcases lines (first ${linesPreview.length}):`)
        linesPreview.forEach((l: string, i: number) => console.log(`  [${i}] ${l}`))
      }
    } catch {}
    
    // Parse HTML content to extract examples and constraints
    const content = question.content || ''
    
    // Extract examples from HTML content - improved parsing
    const examples: Array<{ input: string; output: string; explanation?: string }> = []
    
    // Parse inputs from exampleTestcases (contains ONLY inputs, not outputs)
    let inputsFromTestcases: string[] = []
    if (question.exampleTestcases) {
      const lines = question.exampleTestcases.trim().split('\n').filter((l: string) => l.trim())
      
      // Detect if this is a 2-parameter problem
      // For 2-param problems, exampleTestcases contains: param1, param2, param1, param2, ...
      // For 1-param problems, it contains: param1, param1, param1, ...
      const isLikelyTwoParam = (arr: string[]) => {
        if (arr.length < 2 || arr.length % 2 !== 0) return false
        let indicators = 0
        // Check every odd index (potential second parameters)
        for (let i = 1; i < arr.length; i += 2) {
          const s = arr[i].trim().toLowerCase()
          // Second params are often simple numbers or contain keywords
          if (/^[-+]?\d+$/.test(s) || s.includes('target') || s.includes('k =') || s.includes('rows') || s.includes('cols')) {
            indicators++
          }
        }
        // If at least half of odd-index lines look like second parameters, treat as 2-param
        return indicators >= Math.floor(arr.length / 2) * 0.5
      }

      const twoParam = isLikelyTwoParam(lines)
      try {
        console.log(`[MCP][Import] exampleTestcases parsed lines=${lines.length} twoParam=${twoParam}`)
      } catch {}

      if (twoParam) {
        // Pattern: param1, param2, param1, param2, ...
        for (let i = 0; i < lines.length - 1; i += 2) {
          const param1 = lines[i]?.trim()
          const param2 = lines[i + 1]?.trim()
          if (param1 && param2) {
            inputsFromTestcases.push(`${param1}, ${param2}`)
          }
        }
      } else {
        // Pattern: single param per test case
        inputsFromTestcases = lines.map((l: string) => l.trim())
      }
    }
    
    // Helper to decode HTML entities
    const decodeHtmlEntities = (str: string): string => {
      return str
        .replace(/&quot;/gi, '"')
        .replace(/&apos;/gi, "'")
        .replace(/&#39;/gi, "'")
        .replace(/&#x27;/gi, "'")
        .replace(/&amp;/gi, '&')
        .replace(/&lt;/gi, '<')
        .replace(/&gt;/gi, '>')
        .replace(/&nbsp;/gi, ' ')
    }

    // Extract outputs from HTML content
    if (content) {
      // Look for example blocks in HTML - more robust pattern
      const htmlOutputs: string[] = []
      
      // Try multiple patterns to extract outputs
      const patterns = [
        // Pattern 1: <pre> blocks with plain text (LeetCode's actual format)
        /<pre>\s*<strong>Input:<\/strong>\s*[^\n]+\n\s*<strong>Output:<\/strong>\s*([^\n<]+)/gi,
        // Pattern 2: <strong>Output:</strong> ... <code>...</code>
        /<strong>\s*Output:\s*<\/strong>\s*[^<]*<code>([^<]+)<\/code>/gi,
        // Pattern 3: Output: <code>...</code>
        /Output:\s*<code>([^<]+)<\/code>/gi,
      ]
      
      for (const pattern of patterns) {
        let match
        while ((match = pattern.exec(content)) !== null) {
          const rawOutput = match[1]?.trim()
          if (rawOutput) {
            htmlOutputs.push(decodeHtmlEntities(rawOutput))
          }
        }
        if (htmlOutputs.length > 0) break
      }
      
      // Match inputs from testcases with outputs from HTML
      if (inputsFromTestcases.length > 0 && htmlOutputs.length > 0) {
        const count = Math.min(inputsFromTestcases.length, htmlOutputs.length)
        for (let i = 0; i < count; i++) {
          examples.push({
            input: inputsFromTestcases[i],
            output: htmlOutputs[i]
          })
        }
        try {
          const exPrev = examples.slice(0, 3).map((e) => `(${e.input}) -> ${e.output}`).join(' | ')
          console.log(`[MCP][Import] Built examples (first ${Math.min(3, examples.length)}): ${exPrev}`)
        } catch {}
      } else if (htmlOutputs.length > 0) {
        // Fallback: try to extract inputs from HTML too
        const htmlInputs: string[] = []
        const inputPattern = /<pre>\s*<strong>Input:<\/strong>\s*([^\n]+)/gi
        let match
        while ((match = inputPattern.exec(content)) !== null) {
          const rawInput = match[1]?.trim()
          if (rawInput) {
            htmlInputs.push(decodeHtmlEntities(rawInput))
          }
        }
        
        const count = Math.min(htmlInputs.length, htmlOutputs.length)
        for (let i = 0; i < count; i++) {
          examples.push({
            input: htmlInputs[i],
            output: htmlOutputs[i]
          })
        }
        try {
          const exPrev = examples.slice(0, 3).map((e) => `(${e.input}) -> ${e.output}`).join(' | ')
          console.log(`[MCP][Import] Fallback HTML examples (first ${Math.min(3, examples.length)}): ${exPrev}`)
        } catch {}
      }
    }
    
    // Extract constraints from HTML
    const constraintsMatch = content.match(/<p><strong>Constraints:<\/strong><\/p>\s*<ul>(.*?)<\/ul>/i)
    const constraints: string[] = []
    if (constraintsMatch) {
      const constraintsHtml = constraintsMatch[1]
      const constraintMatches = constraintsHtml.matchAll(/<li>(.*?)<\/li>/gi)
      for (const match of constraintMatches) {
        constraints.push(match[1]?.replace(/<[^>]+>/g, '').trim() || '')
      }
    }
    
    return {
      title: question.title,
      titleSlug: question.titleSlug,
      content: question.content,
      difficulty: question.difficulty,
      tags: question.topicTags?.map((tag: any) => ({ name: tag.name, slug: tag.slug })) || [],
      examples: examples.length > 0 ? examples : undefined,
      constraints: constraints.length > 0 ? constraints : undefined,
      codeSnippets: question.codeSnippets?.map((snippet: any) => ({
        lang: snippet.lang,
        langSlug: snippet.langSlug,
        code: snippet.code,
      })),
    } as LeetCodeProblem
  } catch (error) {
    console.error(`Error getting LeetCode problem ${titleSlug}:`, error)
    throw new Error(`Failed to get LeetCode problem: ${titleSlug}`)
  }
}

/**
 * Get today's daily challenge from LeetCode
 */
export async function getDailyChallenge() {
  try {
    const result = await leetcodeService.fetchDailyChallenge()
    return result
  } catch (error) {
    console.error('Error getting daily challenge:', error)
    throw new Error('Failed to get daily challenge')
  }
}

/**
 * Get LeetCode problems to use as reference examples for AI generation
 * This fetches real LeetCode problems but does NOT import them
 */
export async function getLeetCodeExamplesForAI(params: {
  difficulty: 'easy' | 'medium' | 'hard'
  techStack?: string[]
  limit?: number
}): Promise<LeetCodeProblem[]> {
  try {
    // Map difficulty to LeetCode format
    const difficultyMap: Record<string, 'EASY' | 'MEDIUM' | 'HARD'> = {
      easy: 'EASY',
      medium: 'MEDIUM',
      hard: 'HARD',
    }

    // Convert tech stack to LeetCode tags if needed
    // Common mapping: array, string, dynamic-programming, tree, graph, etc.
    const tags = params.techStack?.map(tag => tag.toLowerCase()) || []

    const problems = await searchLeetCodeProblems({
      difficulty: difficultyMap[params.difficulty.toLowerCase()] || 'MEDIUM',
      tags: tags.length > 0 ? tags : undefined,
      limit: params.limit || 3,
    })

    // The searchProblems returns a list, get full details for each
    const problemsList = Array.isArray(problems) ? problems : problems?.problems || []
    
    // Get full details for each problem
    const detailedProblems = await Promise.all(
      problemsList.slice(0, params.limit || 3).map((p: any) => {
        const slug = p.titleSlug || p.slug || p.id
        if (!slug) return null
        return getLeetCodeProblem(slug).catch(() => null)
      })
    )

    return detailedProblems.filter(Boolean) as LeetCodeProblem[]
  } catch (error) {
    console.error('Error getting LeetCode examples for AI:', error)
    // Don't throw - return empty array so AI generation can continue without examples
    return []
  }
}

