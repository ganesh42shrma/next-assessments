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
    
    // Parse HTML content to extract examples and constraints
    const content = question.content || ''
    
    // Extract examples from HTML content - improved parsing
    const examples: Array<{ input: string; output: string; explanation?: string }> = []
    
    // Try to find example testcases if provided directly
    // Format varies by problem:
    // Two Sum: "[2,7,11,15]\n9\n[3,2,4]\n6" (nums line, target line, nums line, target line, ...)
    // So it's: input1_param1, input1_param2, output1, input2_param1, input2_param2, output2, etc.
    if (question.exampleTestcases) {
      const testcases = question.exampleTestcases.trim().split('\n').filter((l: string) => l.trim())
      
      // For Two Sum specifically: each example has 2 inputs (nums, target) and 1 output
      // So pattern is: [nums], [target], [output], [nums2], [target2], [output2], ...
      // For other problems, it might be different - need to detect pattern
      
      // Try to detect if it's multiple params per example
      // If we have 3+ lines, likely pattern is: param1, param2, output, param1, param2, output...
      if (testcases.length >= 3) {
        // Assume 3 lines per example (could be 2 params + 1 output)
        for (let i = 0; i < testcases.length - 2; i += 3) {
          const param1 = testcases[i]?.trim()
          const param2 = testcases[i + 1]?.trim()
          const output = testcases[i + 2]?.trim()
          
          if (param1 && output) {
            // Combine multiple params into one input string
            const inputStr = param2 ? `${param1}, ${param2}` : param1
            examples.push({ 
              input: inputStr, 
              output: output || ''
            })
          }
        }
      } else if (testcases.length >= 2) {
        // Simple case: input, output pairs
        for (let i = 0; i < testcases.length - 1; i += 2) {
          const input = testcases[i]?.trim()
          const output = testcases[i + 1]?.trim()
          if (input && output) {
            examples.push({ input, output })
          }
        }
      }
    }
    
    // Also try to extract from HTML content as fallback
    if (examples.length === 0 && content) {
      // Look for example blocks in HTML
      const exampleBlockRegex = /Example \d+:[^<]*<pre>[\s\S]*?Input:[^<]*<code>([^<]+)<\/code>[\s\S]*?Output:[^<]*<code>([^<]+)<\/code>/gi
      let match
      while ((match = exampleBlockRegex.exec(content)) !== null) {
        examples.push({
          input: match[1]?.trim() || '',
          output: match[2]?.trim() || '',
        })
      }
    }
    
    // Extract constraints from HTML
    const constraintsMatch = content.match(/<p><strong>Constraints:<\/strong><\/p>\s*<ul>([\s\S]*?)<\/ul>/i)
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

