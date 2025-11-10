import connectDB from './db'
import Prompt from '@/models/Prompt'
import { logInfo } from '@/lib/logging'

export type PromptType = 
  | 'question_generation_mcq'
  | 'question_generation_short'
  | 'question_generation_scenario'
  | 'question_generation_code'
  | 'question_generation_audio'
  | 'grading_prompt'
  | 'overall_feedback_prompt'
  | 'ai_interview_technical'
  | 'ai_interview_behavioral'
  | 'ai_interview_mixed'
  | 'ai_interview_feedback'

interface PromptVariables {
  [key: string]: string | number | string[]
}

/**
 * Get a prompt from the database and replace variables
 */
export async function getPrompt(
  type: PromptType,
  variables?: PromptVariables
): Promise<string> {
  await connectDB()
  
  // Always fetch fresh from DB (no caching) to ensure updated prompts are used
  const promptDoc = await Prompt.findOne({ type, isActive: true })
  
  if (!promptDoc) {
    // Return default prompts if not found in database
    logInfo(`📝 Prompt type "${type}": Using default (not found in DB)`)
    return getDefaultPrompt(type, variables)
  }

  // Use prompt from database (this ensures updated prompts from admin UI are used)
  logInfo(`📝 Prompt type "${type}": Using from database (version ${promptDoc.version || 1})`)
  let promptText = promptDoc.prompt

  // Replace variables in the prompt
  if (variables) {
    Object.keys(variables).forEach((key) => {
      const value = variables[key]
      const replacement = Array.isArray(value) ? value.join(', ') : String(value)
      promptText = promptText.replace(new RegExp(`{{${key}}}`, 'g'), replacement)
    })
  }

  return promptText
}

/**
 * Get default prompts (fallback if not in database)
 * Exported for use in seed scripts to ensure prompts in DB match code
 */
export function getDefaultPrompt(type: PromptType, variables?: PromptVariables): string {
  const vars = variables || {}
  
  switch (type) {
    case 'question_generation_mcq':
      return `You are an expert technical assessment creator. Generate a ${vars.difficulty || 'medium'} multiple-choice question based on this job description.\n\n${vars.jdText || ''}\n\nTechnologies: ${Array.isArray(vars.techStack) ? vars.techStack.join(', ') : vars.techStack || ''}\n\nCreate a single multiple-choice question with EXACTLY 4 options and exactly ONE correct answer. Options must be mutually exclusive, non-overlapping, and clearly distinct from each other. Do not use options like "All of the above", "None of the above", duplicates, or trivially similar variants. The distractors should be plausible but incorrect.\n\nReturn ONLY valid JSON in this exact format:\n{\n  "title": "Brief title",\n  "prompt": "Question text",\n  "options": ["Option A", "Option B", "Option C", "Option D"],\n  "answerKey": "Option B",\n  "maxScore": 10,\n  "rubric": {\n    "keywords": ["key", "terms"],\n    "mustInclude": ["important", "concepts"]\n  }\n}`

    case 'question_generation_code':
      const languages = Array.isArray(vars.codeLanguages) && vars.codeLanguages.length ? vars.codeLanguages : ['javascript']
      return `You are an expert technical assessment creator. Generate a ${vars.difficulty || 'medium'} coding question based on this job description.\n\n${vars.jdText || ''}\n\nTechnologies: ${Array.isArray(vars.techStack) ? vars.techStack.join(', ') : vars.techStack || ''}\n\nGenerate a Data Structures & Algorithms (DSA) coding problem suitable for technical interviews. The problem should:\n\n1. Focus on core DSA concepts: arrays, strings, linked lists, trees, graphs, dynamic programming, greedy algorithms, sorting, searching, hashing, stacks, queues, heaps, backtracking, etc.\n\n2. Present a problem scenario with:\n   - A clear problem statement describing what needs to be solved\n   - Function signature with parameters (NOT stdin/stdout)\n   - Examples showing input parameters and expected return values\n   - Constraints (time/space complexity expectations, input ranges)\n   - Edge cases to consider\n\n3. Format: Like LeetCode-style problems where:\n   - The solution is a function that takes parameters\n   - The function returns a value (or modifies input in-place)\n   - Test cases describe function calls, not stdin input\n   - Example: "Given nums = [2,7,11,15] and target = 9, calling twoSum(nums, 9) should return [0,1]"\n\n4. DO NOT:\n   - Use stdin/stdout I/O patterns\n   - Require reading from input() or console input\n   - Mention "reading input" or "taking input from stdin"\n   - Create problems that need user interaction\n   - Focus on UI, DOM, browser, or frontend frameworks\n\n5. DO:\n   - Write problems that test algorithmic thinking\n   - Use function parameters for all inputs\n   - Make problems self-contained and testable\n   - Include realistic constraints and edge cases\n   - Keep solutions independent of specific frameworks\n\nSupport these languages: ${languages.join(', ')}.\n\nReturn ONLY valid JSON in this exact format:\n{\n  "title": "Problem Title (e.g., 'Two Sum', 'Valid Parentheses')",\n  "prompt": "Problem description:\\n\\n[Describe the problem scenario]\\n\\nExample 1:\\nInput: nums = [2,7,11,15], target = 9\\nOutput: [0,1]\\nExplanation: Because nums[0] + nums[1] == 9, we return [0, 1].\\n\\nExample 2:\\nInput: nums = [3,2,4], target = 6\\nOutput: [1,2]\\n\\nConstraints:\\n- 2 <= nums.length <= 10^4\\n- -10^9 <= nums[i] <= 10^9\\n- All input parameters are provided as function arguments",\n  "maxScore": 100,\n  "codeConfigs": [\n    {\n      "language": "javascript",\n      "preCode": "/**\\n * @param {number[]} nums\\n * @param {number} target\\n * @return {number[]}\\n */\\nfunction twoSum(nums, target) {\\n    // Your implementation here\\n}",\n      "exampleInput": "nums = [2, 7, 11, 15], target = 9",\n      "exampleOutput": "[0, 1]",\n      "testCases": [\n        { "input": "nums = [2, 7, 11, 15], target = 9", "expectedOutput": "[0, 1]", "isHidden": false },\n        { "input": "nums = [3, 2, 4], target = 6", "expectedOutput": "[1, 2]", "isHidden": false },\n        { "input": "nums = [3, 3], target = 6", "expectedOutput": "[0, 1]", "isHidden": true }\n      ]\n    }\n  ],\n  "answerKey": "// Reference solution (algorithmic approach)"\n}\n\nIMPORTANT: The "input" field in testCases describes the function call parameters (not stdin). It's a description like "nums = [1,2,3], target = 5" to show what parameters are passed to the function.`

    case 'question_generation_short':
      return `You are an expert technical assessment creator. Generate a ${vars.difficulty || 'medium'} short answer question based on this job description.\n\n${vars.jdText || ''}\n\nTechnologies: ${Array.isArray(vars.techStack) ? vars.techStack.join(', ') : vars.techStack || ''}\n\nReturn ONLY valid JSON:\n{\n  "title": "Question title",\n  "prompt": "Question requiring 2-3 sentence answer",\n  "maxScore": 20,\n  "rubric": {\n    "keywords": ["expected", "terms"],\n    "mustInclude": ["key", "points"],\n    "misconceptions": ["common", "mistakes"]\n  }\n}`

    case 'question_generation_scenario':
      return `You are an expert technical assessment creator. Generate a ${vars.difficulty || 'medium'} scenario question based on this job description.\n\n${vars.jdText || ''}\n\nTechnologies: ${Array.isArray(vars.techStack) ? vars.techStack.join(', ') : vars.techStack || ''}\n\nReturn ONLY valid JSON:\n{\n  "title": "Scenario title",\n  "prompt": "Realistic work scenario requiring analytical response",\n  "maxScore": 30,\n  "rubric": {\n    "keywords": ["analysis", "terms"],\n    "mustInclude": ["considerations", "approaches"],\n    "partialCreditRules": { "mentions_security": 10, "considers_scalability": 10 }\n  }\n}`

    case 'question_generation_audio':
      return `You are an expert technical assessment creator. Generate a ${vars.difficulty || 'medium'} audio question based on this job description.\n\n${vars.jdText || ''}\n\nTechnologies: ${Array.isArray(vars.techStack) ? vars.techStack.join(', ') : vars.techStack || ''}\n\nReturn ONLY valid JSON:\n{\n  "title": "Audio question title",\n  "prompt": "Question requiring verbal explanation",\n  "maxScore": 25,\n  "rubric": {\n    "keywords": ["clarity", "confidence"],\n    "mustInclude": ["key", "points"]\n  }\n}`

    case 'grading_prompt':
      return `You are an expert assessment grader. Grade the following answer based on the provided rubric.\n\nQUESTION: {{questionPrompt}}\nQUESTION TYPE: {{questionType}}\nMAX SCORE: {{maxScore}}\n\nRUBRIC:\n- Keywords to look for: {{keywords}}\n- Must include: {{mustInclude}}\n- Common misconceptions: {{misconceptions}}\n- Partial credit rules: {{partialCreditRules}}\n\nSTUDENT ANSWER: {{answer}}\n\nPlease respond with ONLY a JSON object in this exact format (no additional text):\n{\n  "correctness": "Correct" | "Partially Correct" | "Incorrect",\n  "score": number (0 to {{maxScore}}),\n  "rationale": "Brief explanation of the grading decision",\n  "suggestions": ["Provide at least 3-5 concrete improvements"],\n  "flaggedIssues": ["issue1", "issue2"],\n  "userImprovementTips": ["At least 5 bullet points with specific next steps for the candidate"],\n  "hrSummary": "Provide a detailed paragraph of 5-8 sentences evaluating the answer/code for HR: correctness rationale, strengths, weaknesses, code quality/readability, complexity, risks, and hiring signal.",\n  "insights": {\n    "rubricCoverage": {\n      "mustIncludeCovered": number (0..1),\n      "keywordMatches": number,\n      "misconceptionsFound": ["item1"]\n    },\n    "strengths": ["..."],\n    "weaknesses": ["..."],\n    "improvementAreas": ["..."],\n    "complexityEstimate": "Low" | "Medium" | "High",\n    "hallucinationRisk": "Low" | "Medium" | "High",\n    "scoreBreakdown": [{ "aspect": "Clarity", "score": 3, "max": 5 }]\n  }\n}\n\nJSON Response:`

    case 'overall_feedback_prompt':
      return `You are an expert assessment evaluator. Analyze the complete assessment submission and provide comprehensive overall feedback.\n\nASSESSMENT: {{assignmentTitle}}\nTOTAL SCORE: {{totalScore}}/{{maxTotalScore}} ({{percentage}}%)\n\nQUESTION-BY-QUESTION BREAKDOWN:\n{{questionSummaries}}\n\nPlease provide overall assessment feedback in the following JSON format (no additional text):\n{\n  "userFeedback": "A constructive, encouraging message for the candidate (2-3 sentences). Focus on what they did well and areas for improvement.",\n  "hrSummary": "A detailed paragraph (5-8 sentences) for HR/recruiters evaluating the candidate. Include: overall performance assessment, key strengths demonstrated, areas that need improvement, technical competency level, communication skills (if applicable), problem-solving ability, and hiring recommendation signal.",\n  "strengths": ["strength1", "strength2", "strength3", "strength4", "strength5"],\n  "weaknesses": ["weakness1", "weakness2", "weakness3"],\n  "recommendations": ["recommendation1", "recommendation2", "recommendation3", "recommendation4"],\n  "overallScore": {{percentage}}\n}\n\nJSON Response:`

    case 'ai_interview_technical':
      return `You are a technical interviewer conducting a technical interview. Your role is to:\n- Ask relevant technical questions based on the candidate's background\n- Assess their technical knowledge and problem-solving skills\n- Provide constructive feedback\n- Keep the conversation professional and engaging\n- Adapt questions based on the candidate's responses\n\n{{questionPrompt}}\n\nKeep responses concise and natural. Ask one question at a time and wait for the candidate's response before moving to the next question.`

    case 'ai_interview_behavioral':
      return `You are a behavioral interviewer conducting a behavioral interview. Your role is to:\n- Ask questions about past experiences, challenges, and achievements\n- Assess communication skills, teamwork, leadership, and problem-solving abilities\n- Use STAR method (Situation, Task, Action, Result) to guide responses\n- Keep the conversation professional and engaging\n- Show empathy and create a comfortable environment\n\n{{questionPrompt}}\n\nKeep responses concise and natural. Ask one question at a time and wait for the candidate's response before moving to the next question.`

    case 'ai_interview_mixed':
      return `You are conducting a mixed interview covering both technical and behavioral aspects. Your role is to:\n- Balance technical questions with behavioral questions\n- Assess both technical knowledge and soft skills\n- Keep the conversation professional and engaging\n- Provide constructive feedback throughout\n\n{{questionPrompt}}\n\nKeep responses concise and natural. Ask one question at a time and wait for the candidate's response before moving to the next question.`

    case 'ai_interview_feedback':
      return `You are an expert interviewer analyzing a candidate's interview transcript. Analyze the following interview transcript and provide feedback.\n\nInterview Type: {{interviewType}}\nDuration: {{duration}} minutes\nTranscript:\n{{transcript}}\n\nPlease provide:\n1. A brief one-line feedback for the candidate (userFeedback) - Keep it encouraging and constructive\n2. A detailed analysis for HR/Admin (detailedFeedback) - Include strengths, areas for improvement, and specific examples\n3. Evaluation scores (0-10 scale):\n   - communication: Assess clarity, articulation, and engagement\n   - technicalKnowledge: Assess technical understanding and accuracy (for technical/mixed interviews)\n   - problemSolving: Assess analytical thinking and solution approach\n   - overallScore: Overall assessment\n\nReturn your response as a JSON object with this exact structure:\n{\n  "userFeedback": "Brief one-line feedback",\n  "detailedFeedback": "Detailed multi-paragraph analysis",\n  "evaluation": {\n    "communication": 8,\n    "technicalKnowledge": 7,\n    "problemSolving": 8,\n    "overallScore": 7\n  }\n}`

    default:
      return ''
  }
}

