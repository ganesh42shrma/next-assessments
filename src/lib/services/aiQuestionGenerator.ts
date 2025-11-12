import { HfInference } from '@huggingface/inference'
import { logInfo, logWarn } from '@/lib/logging'
import { QuestionType } from '@/store/slices/aiGenerationSlice'

const HUGGINGFACE_API_KEY = process.env.HUGGINGFACE_API_KEY!
const HUGGINGFACE_MODEL = process.env.HUGGINGFACE_MODEL || 'moonshotai/Kimi-K2-Instruct'

const hf = new HfInference(HUGGINGFACE_API_KEY)

export interface GenerateQuestionParams {
  type: QuestionType
  jdText: string
  difficulty: 'easy' | 'medium' | 'hard'
  techStack: string[]
  codeLanguages?: string[]
  useLeetCodeExamples?: boolean // Optionally use LeetCode problems as reference
  stream?: boolean // Enable streaming responses
  onToken?: (token: string) => void // Callback for streaming tokens
}

export async function generateQuestionWithAI(params: GenerateQuestionParams) {
  const { type, jdText, difficulty, techStack, codeLanguages, useLeetCodeExamples, stream, onToken } = params
  
  // Fetch LeetCode examples if requested (only for code questions)
  let leetcodeExamples: any[] = []
  if (useLeetCodeExamples && type === 'code') {
    try {
      const { getLeetCodeExamplesForAI } = await import('./leetcodeService')
      leetcodeExamples = await getLeetCodeExamplesForAI({
        difficulty,
        techStack,
        limit: 3,
      })
    } catch (error) {
      logWarn('Failed to fetch LeetCode examples, continuing without them', { error })
    }
  }
  
  // Try to get prompt from database first (ensures updated prompts are used)
  let prompt: string
  let promptSource: 'db' | 'default' = 'default'
  try {
    const { getPrompt } = await import('@/lib/promptService')
    const promptType = `question_generation_${type}` as any
    prompt = await getPrompt(promptType, {
      jdText,
      difficulty,
      techStack,
      codeLanguages: codeLanguages || [],
    })
    promptSource = 'db'
    logInfo(`✅ Using question generation prompt from database for type: ${type} (updated prompts will be used)`)
    // If no LeetCode examples, append them if provided
    if (leetcodeExamples.length > 0 && type === 'code') {
      const leetCodeSection = buildLeetCodeSection(leetcodeExamples)
      prompt = prompt + '\n\n' + leetCodeSection
    }
  } catch (error) {
    logWarn('⚠️ Failed to load prompt from database, using default', { error })
    prompt = buildPrompt(type, jdText, difficulty, techStack, codeLanguages, leetcodeExamples)
    promptSource = 'default'
  }

  const text = await generateText(prompt, onToken)
  const data = parseAIResponse(text, type)
  validateQuestionData(data, type)
  return { question: data, meta: { promptSource } }
}

async function generateText(prompt: string, onToken?: (token: string) => void): Promise<string> {
  logInfo('📝 Using prompt from database (if updated in admin UI, the updated prompt is used)')
  logInfo('📝 Prompt length information', { promptLength: prompt.length })
  
  // If streaming is requested, use streamChatCompletion
  if (onToken) {
    let fullContent = ''
    const stream = hf.chatCompletionStream({
      model: HUGGINGFACE_MODEL,
      messages: [{ role: 'user', content: prompt }],
      max_tokens: 2000,
      temperature: 0.7,
    })
    
    for await (const chunk of stream) {
      const token = chunk?.choices?.[0]?.delta?.content || ''
      if (token) {
        fullContent += token
        onToken(token) // Call the callback with each token
        await new Promise(resolve => setTimeout(resolve, 30)); // Simulate word-by-word delay
      }
    }
    
    if (!fullContent) {
      throw new Error('No content generated from streaming')
    }
    return fullContent
  } else {
    // Non-streaming request
    const chat = await hf.chatCompletion({
      model: HUGGINGFACE_MODEL,
      messages: [{ role: 'user', content: prompt }],
      max_tokens: 2000,
      temperature: 0.7,
    })
    
    const content = chat?.choices?.[0]?.message?.content
    if (content) return content
    throw new Error('Empty chat completion')
  }
}

function buildLeetCodeSection(leetcodeExamples: any[]): string {
  let section = `\nHere are some real LeetCode problems as reference examples (use these as inspiration but create an original problem):\n\n`
  leetcodeExamples.forEach((example, idx) => {
    section += `Example ${idx + 1}: ${example.title}\n`
    if (example.content) {
      const contentPreview = example.content.substring(0, 300)
      section += `Problem: ${contentPreview}...\n`
    }
    if (example.examples && example.examples.length > 0) {
      section += `Example I/O: ${example.examples[0].input} -> ${example.examples[0].output}\n`
    }
    section += `\n`
  })
  section += `\nCreate an ORIGINAL problem inspired by these examples but tailored to the job description above. Do NOT copy these problems directly.\n\n`
  return section
}

function buildPrompt(
  type: QuestionType,
  jdText: string,
  difficulty: string,
  techStack: string[],
  codeLanguages?: string[],
  leetcodeExamples: any[] = []
): string {
  let base = `You are an expert technical assessment creator. Generate a ${difficulty} ${type} question based on this job description.\n\n${jdText}\n\nTechnologies: ${techStack.join(', ')}\n\n`
  
  // Add LeetCode examples as reference if provided
  if (leetcodeExamples.length > 0 && type === 'code') {
    base += buildLeetCodeSection(leetcodeExamples)
  }
  switch (type) {
    case 'mcq':
      return (
        base +
        `Create a single multiple-choice question with EXACTLY 4 options and exactly ONE correct answer. Options must be mutually exclusive, non-overlapping, and clearly distinct from each other. Do not use options like "All of the above", "None of the above", duplicates, or trivially similar variants. The distractors should be plausible but incorrect.\n\nReturn ONLY valid JSON in this exact format:\n{\n  "title": "Brief title",\n  "prompt": "Question text",\n  "options": ["Option A", "Option B", "Option C", "Option D"],\n  "answerKey": "Option B",\n  "maxScore": 10,\n  "rubric": {\n    "keywords": ["key", "terms"],\n    "mustInclude": ["important", "concepts"]\n  }\n}`
      )
    case 'code': {
      const languages = codeLanguages && codeLanguages.length ? codeLanguages : ['javascript']
      return (
        base +
        `Generate a Data Structures & Algorithms (DSA) coding problem suitable for technical interviews. The problem should:

1. Focus on core DSA concepts: arrays, strings, linked lists, trees, graphs, dynamic programming, greedy algorithms, sorting, searching, hashing, stacks, queues, heaps, backtracking, etc.

2. Present a problem scenario with:
   - A clear problem statement describing what needs to be solved
   - Function signature with parameters (NOT stdin/stdout)
   - Examples showing input parameters and expected return values
   - Constraints (time/space complexity expectations, input ranges)
   - Edge cases to consider

3. Format: Like LeetCode-style problems where:
   - The solution is a function that takes parameters
   - The function returns a value (or modifies input in-place)
   - Test cases describe function calls, not stdin input
   - Example: "Given nums = [2,7,11,15] and target = 9, calling twoSum(nums, 9) should return [0,1]"

4. DO NOT:
   - Use stdin/stdout I/O patterns
   - Require reading from input() or console input
   - Mention "reading input" or "taking input from stdin"
   - Create problems that need user interaction
   - Focus on UI, DOM, browser, or frontend frameworks

5. DO:
   - Write problems that test algorithmic thinking
   - Use function parameters for all inputs
   - Make problems self-contained and testable
   - Include realistic constraints and edge cases
   - Keep solutions independent of specific frameworks

Support these languages: ${languages.join(', ')}. 

Return ONLY valid JSON in this exact format:
{
  "title": "Problem Title (e.g., 'Two Sum', 'Valid Parentheses')",
  "prompt": "Problem description:\n\n[Describe the problem scenario]\n\nExample 1:\nInput: nums = [2,7,11,15], target = 9\nOutput: [0,1]\nExplanation: Because nums[0] + nums[1] == 9, we return [0, 1].\n\nExample 2:\nInput: nums = [3,2,4], target = 6\nOutput: [1,2]\n\nConstraints:\n- 2 <= nums.length <= 10^4\n- -10^9 <= nums[i] <= 10^9\n- All input parameters are provided as function arguments",
  "maxScore": 100,
  "codeConfigs": [
    {
      "language": "javascript",
      "preCode": "/**\n * @param {number[]} nums\n * @param {number} target\n * @return {number[]}\n */\nfunction twoSum(nums, target) {\n    // Your implementation here\n}",
      "exampleInput": "nums = [2, 7, 11, 15], target = 9",
      "exampleOutput": "[0, 1]",
      "testCases": [
        { "input": "nums = [2, 7, 11, 15], target = 9", "expectedOutput": "[0, 1]", "isHidden": false },
        { "input": "nums = [3, 2, 4], target = 6", "expectedOutput": "[1, 2]", "isHidden": false },
        { "input": "nums = [3, 3], target = 6", "expectedOutput": "[0, 1]", "isHidden": true }
      ]
    }
  ],
  "answerKey": "// Reference solution (algorithmic approach)"
}

IMPORTANT: The "input" field in testCases describes the function call parameters (not stdin). It's a description like "nums = [1,2,3], target = 5" to show what parameters are passed to the function.`
      )
    }
    case 'short':
      return (
        base +
        `Return ONLY valid JSON:\n{\n  "title": "Question title",\n  "prompt": "Question requiring 2-3 sentence answer",\n  "maxScore": 20,\n  "rubric": {\n    "keywords": ["expected", "terms"],\n    "mustInclude": ["key", "points"],\n    "misconceptions": ["common", "mistakes"]\n  }\n}`
      )
    case 'scenario':
      return (
        base +
        `Return ONLY valid JSON:\n{\n  "title": "Scenario title",\n  "prompt": "Realistic work scenario requiring analytical response",\n  "maxScore": 30,\n  "rubric": {\n    "keywords": ["analysis", "terms"],\n    "mustInclude": ["considerations", "approaches"],\n    "partialCreditRules": { "mentions_security": 10, "considers_scalability": 10 }\n  }\n}`
      )
    case 'audio':
      return (
        base +
        `Return ONLY valid JSON:\n{\n  "title": "Audio question title",\n  "prompt": "Question requiring verbal explanation",\n  "maxScore": 25,\n  "rubric": {\n    "keywords": ["clarity", "confidence"],\n    "mustInclude": ["key", "points"]\n  }\n}`
      )
    default:
      throw new Error(`Unknown question type: ${type}`)
  }
}

function parseAIResponse(text: string, type: QuestionType) {
  let cleaned = text.trim()
  cleaned = cleaned.replace(/```json\n?/g, '').replace(/```\n?/g, '')
  const jsonMatch = cleaned.match(/\{[\s\S]*\}/)
  if (!jsonMatch) throw new Error('No valid JSON found in AI response')
  const parsed = JSON.parse(jsonMatch[0])
  parsed.type = type
  return parsed
}

function validateQuestionData(data: any, type: QuestionType) {
  if (!data.prompt) throw new Error('Missing prompt')
  if (typeof data.maxScore !== 'number' || data.maxScore < 0) throw new Error('Invalid maxScore')
  if (type === 'mcq') {
    if (!Array.isArray(data.options) || data.options.length !== 4) throw new Error('MCQ must have 4 options')
    // Normalize options by trimming whitespace and collapsing identical options case-insensitively
    const trimmed = data.options.map((o: string) => (typeof o === 'string' ? o.trim() : o))
    data.options = trimmed
    const unique = new Set(trimmed.map((o: string) => (typeof o === 'string' ? o.toLowerCase() : o)))
    if (unique.size !== 4) throw new Error('MCQ options must be distinct')
    if (!data.answerKey) throw new Error('MCQ must have answerKey')
    const ak = typeof data.answerKey === 'string' ? data.answerKey.trim() : data.answerKey
    const matched = trimmed.find((o: string) =>
      typeof o === 'string' && typeof ak === 'string' && o.trim().toLowerCase() === ak.toLowerCase()
    )
    if (matched) {
      // Snap answerKey to the exact option string to avoid whitespace/case mismatches
      data.answerKey = matched
    } else {
      throw new Error('answerKey must be one of the options')
    }
  }
  if (type === 'code') {
    if (!Array.isArray(data.codeConfigs) || data.codeConfigs.length === 0) throw new Error('Code question must have codeConfigs')
    data.codeConfigs.forEach((c: any) => {
      if (!c.language) throw new Error('Code config missing language')
      if (!Array.isArray(c.testCases) || c.testCases.length === 0) throw new Error('Code config must have testCases')
    })
  }
}


