import { HfInference } from '@huggingface/inference'
import { AIFeedback, OverallFeedback } from '@/types/grading'

const HUGGINGFACE_API_KEY = process.env.HUGGINGFACE_API_KEY!
// Default model for AI grading
const HUGGINGFACE_MODEL = process.env.HUGGINGFACE_MODEL || 'moonshotai/Kimi-K2-Instruct'

// Initialize Hugging Face client
const hf = new HfInference(HUGGINGFACE_API_KEY)

export async function gradeResponse(
  question: {
    prompt: string
    type: string
    rubric?: {
      keywords: string[]
      mustInclude: string[]
      misconceptions?: string[]
      partialCreditRules?: Record<string, number>
    }
    maxScore: number
  },
  answer: string
): Promise<AIFeedback> {
  try {
    console.log('Starting AI grading for question type:', question.type)
    const prompt = await createGradingPrompt(question, answer)
    console.log(`AI prompt chars: ${prompt.length}`)
    const t0 = Date.now()
    const generatedText = await generateTextWithHF(prompt)
    const durationMs = Date.now() - t0
    console.log('AI generated text length:', generatedText.length)
    console.log(`AI generation durationMs: ${durationMs}`)
    try {
      console.log('AI raw preview:', generatedText.slice(0, 300))
    } catch {}
    
    const result = parseAIResponse(generatedText, question.maxScore)
    console.log('AI grading result:', { score: result.score, correctness: result.correctness })
    return result
  } catch (error) {
    console.error('AI grading error:', error)
    console.log('Falling back to basic scoring')
    return createFallbackFeedback(question, answer)
  }
}

async function generateTextWithHF(prompt: string): Promise<string> {
  // Mock mode for local/testing without external calls
  // CRITICAL: Never allow mock mode in production
  const isProduction = process.env.NODE_ENV === 'production'
  if (process.env.MOCK_AI_GRADING === 'true' && !isProduction) {
    try {
      // Try to infer max score and some rubric bits from the prompt string
      const maxMatch = prompt.match(/MAX SCORE:\s*(\d+)/)
      const maxScore = maxMatch ? Number(maxMatch[1]) || 10 : 10
      const mustIncludeMatch = prompt.match(/Must include:\s*([^\n]+)/)
      const keywordsMatch = prompt.match(/Keywords to look for:\s*([^\n]+)/)
      const mustInclude = mustIncludeMatch?.[1]?.split(',').map(s => s.trim()).filter(Boolean) || []
      const keywords = keywordsMatch?.[1]?.split(',').map(s => s.trim()).filter(Boolean) || []

      const mock = {
        correctness: 'Partially Correct',
        score: Math.round(maxScore * 0.6),
        rationale: 'Answer covers some required points but misses depth in key areas.',
        suggestions: [
          'Address all must-include items explicitly',
          'Provide clearer justification and examples',
        ],
        flaggedIssues: [],
        insights: {
          rubricCoverage: {
            mustIncludeCovered: mustInclude.length > 0 ? 0.5 : 0,
            keywordMatches: keywords.length > 0 ? Math.min(2, keywords.length) : 0,
            misconceptionsFound: [],
          },
          strengths: ['Reasonable structure', 'Touches on relevant concepts'],
          weaknesses: ['Lacks specificity', 'Insufficient coverage of must-include items'],
          improvementAreas: ['Expand on critical steps', 'Add concrete examples'],
          complexityEstimate: 'Medium',
          hallucinationRisk: 'Low',
          scoreBreakdown: [
            { aspect: 'Clarity', score: 3, max: 5 },
            { aspect: 'Coverage', score: 3, max: 5 },
            { aspect: 'Accuracy', score: 3, max: 5 },
          ],
        },
      }

      // Persist raw for debugging if asked
      ;(globalThis as any).__lastAIRaw = {
        provider: 'mock',
        endpoint: 'mockCompletion',
        model: 'mock-grader',
        response: mock,
      }

      return JSON.stringify(mock)
    } catch {
      // Fall through to normal flow if mock construction fails
    }
  }

  console.log('Calling Hugging Face chatCompletion with model:', HUGGINGFACE_MODEL)
  console.log('📝 Prompt source: Database (if updated in admin UI, the updated prompt is used)')
  console.log(`📝 Prompt length: ${prompt.length} characters`)
  
  try {
    const chatResponse = await hf.chatCompletion({
      model: HUGGINGFACE_MODEL,
      messages: [
        {
          role: 'user',
          content: prompt, // This prompt comes from DB (if available) or defaults
        },
      ],
      max_tokens: 500,
      temperature: 0.2,
    })
    
    if (chatResponse?.choices?.[0]?.message?.content) {
      console.log('ChatCompletion successful, response length:', chatResponse.choices[0].message.content.length)
      return chatResponse.choices[0].message.content
    } else {
      throw new Error('No content in chat response')
    }
  } catch (err) {
    const error = err as Error
    console.log('ChatCompletion failed:', error.message)
    
    // Fallback to textGeneration for models that don't support chat
    try {
      console.log('Trying textGeneration fallback...')
      const gen = await hf.textGeneration({
        model: HUGGINGFACE_MODEL,
        inputs: prompt,
        parameters: {
          max_new_tokens: 500,
          temperature: 0.2,
          return_full_text: false,
        },
      })
      console.log('TextGeneration successful, response length:', gen.generated_text?.length || 0)
      return gen.generated_text || ''
    } catch (textErr) {
      const textError = textErr as Error
      console.error('TextGeneration also failed:', textError.message)
      throw new Error(`All AI generation methods failed: ${textError.message}`)
    }
  }
}

export async function createGradingPrompt(
  question: {
    prompt: string
    type: string
    rubric?: {
      keywords: string[]
      mustInclude: string[]
      misconceptions?: string[]
      partialCreditRules?: Record<string, number>
    }
    maxScore: number
  },
  answer: string
): Promise<string> {
  const rubric = question.rubric || { keywords: [], mustInclude: [] }
  
  // Try to get prompt from database first (ensures updated prompts are used)
  try {
    const { getPrompt } = await import('@/lib/promptService')
    const prompt = await getPrompt('grading_prompt', {
      questionPrompt: question.prompt,
      questionType: question.type,
      maxScore: question.maxScore,
      keywords: rubric.keywords?.join(', ') || 'None specified',
      mustInclude: rubric.mustInclude?.join(', ') || 'None specified',
      misconceptions: rubric.misconceptions?.join(', ') || 'None specified',
      partialCreditRules: JSON.stringify(rubric.partialCreditRules || {}),
      answer,
    })
    console.log('✅ Using grading prompt from database (updated prompts will be used)')
    return prompt
  } catch (error) {
    console.warn('⚠️ Failed to load grading prompt from database, using default:', error)
    // Fallback to default prompt
    return `You are an expert assessment grader. Grade the following answer based on the provided rubric.

QUESTION: ${question.prompt}
QUESTION TYPE: ${question.type}
MAX SCORE: ${question.maxScore}

RUBRIC:
- Keywords to look for: ${rubric.keywords?.join(', ') || 'None specified'}
- Must include: ${rubric.mustInclude?.join(', ') || 'None specified'}
- Common misconceptions: ${rubric.misconceptions?.join(', ') || 'None specified'}
- Partial credit rules: ${JSON.stringify(rubric.partialCreditRules || {})}

STUDENT ANSWER: ${answer}

Please respond with ONLY a JSON object in this exact format (no additional text):
{
  "correctness": "Correct" | "Partially Correct" | "Incorrect",
  "score": number (0 to ${question.maxScore}),
  "rationale": "Brief explanation of the grading decision",
  "suggestions": ["Provide at least 3-5 concrete improvements"],
  "flaggedIssues": ["issue1", "issue2"],
  "userImprovementTips": ["At least 5 bullet points with specific next steps for the candidate"],
  "hrSummary": "Provide a detailed paragraph of 5-8 sentences evaluating the answer/code for HR: correctness rationale, strengths, weaknesses, code quality/readability, complexity, risks, and hiring signal.",
  "insights": {
    "rubricCoverage": {
      "mustIncludeCovered": number (0..1),
      "keywordMatches": number,
      "misconceptionsFound": ["item1"]
    },
    "strengths": ["..."],
    "weaknesses": ["..."],
    "improvementAreas": ["..."],
    "complexityEstimate": "Low" | "Medium" | "High",
    "hallucinationRisk": "Low" | "Medium" | "High",
    "scoreBreakdown": [{ "aspect": "Clarity", "score": 3, "max": 5 }]
  }
}

JSON Response:`
  }
}

function parseAIResponse(generatedText: string, maxScore: number): AIFeedback {
  try {
    // Clean the response - remove markdown code blocks if present
    let cleaned = generatedText.trim()
    cleaned = cleaned.replace(/```json\n?/g, '').replace(/```\n?/g, '')
    
    // Extract JSON from the response
    const jsonMatch = cleaned.match(/\{[\s\S]*\}/)
    if (!jsonMatch) {
      console.warn('No JSON found in response:', generatedText.substring(0, 200))
      throw new Error('No JSON found in response')
    }

    const parsed = JSON.parse(jsonMatch[0])
    
    // Validate required fields
    if (!parsed.correctness || typeof parsed.score !== 'number') {
      throw new Error('Invalid response structure')
    }
    
    // Normalize the response
    const feedback: AIFeedback = {
      correctness: ['Correct', 'Partially Correct', 'Incorrect'].includes(parsed.correctness)
        ? parsed.correctness
        : 'Incorrect',
      score: Math.min(Math.max(Math.round(parsed.score), 0), maxScore),
      rationale: parsed.rationale || 'No rationale provided',
      suggestions: Array.isArray(parsed.suggestions) ? parsed.suggestions : [],
      flaggedIssues: Array.isArray(parsed.flaggedIssues) ? parsed.flaggedIssues : [],
      userImprovementTips: Array.isArray(parsed.userImprovementTips) ? parsed.userImprovementTips : undefined,
      hrSummary: typeof parsed.hrSummary === 'string' ? parsed.hrSummary : undefined,
    }

    if (parsed.insights) {
      feedback.insights = {
        rubricCoverage: parsed.insights.rubricCoverage && {
          mustIncludeCovered: Number(parsed.insights.rubricCoverage.mustIncludeCovered) || 0,
          keywordMatches: Number(parsed.insights.rubricCoverage.keywordMatches) || 0,
          misconceptionsFound: Array.isArray(parsed.insights.rubricCoverage.misconceptionsFound)
            ? parsed.insights.rubricCoverage.misconceptionsFound
            : [],
        },
        strengths: Array.isArray(parsed.insights.strengths) ? parsed.insights.strengths : [],
        weaknesses: Array.isArray(parsed.insights.weaknesses) ? parsed.insights.weaknesses : [],
        improvementAreas: Array.isArray(parsed.insights.improvementAreas) ? parsed.insights.improvementAreas : [],
        complexityEstimate: parsed.insights.complexityEstimate,
        hallucinationRisk: parsed.insights.hallucinationRisk,
        scoreBreakdown: Array.isArray(parsed.insights.scoreBreakdown) ? parsed.insights.scoreBreakdown : [],
      }
    }

    return feedback
  } catch (error) {
    console.error('Failed to parse AI response:', error)
    console.log('Raw response:', generatedText.substring(0, 500))
    throw error // Re-throw to trigger fallback
  }
}

function createFallbackFeedback(
  question: { maxScore: number; rubric?: any },
  answer: string
): AIFeedback {
  const rubric = question.rubric || {}
  let score = 0
  
  if (answer.trim().length > 0) {
    // Base score for providing an answer
    score = Math.floor(question.maxScore * 0.3)
    
    // Check for required elements
    if (rubric.mustInclude?.length > 0) {
      const includedCount = rubric.mustInclude.filter((item: string) =>
        answer.toLowerCase().includes(item.toLowerCase())
      ).length
      score += Math.floor((includedCount / rubric.mustInclude.length) * question.maxScore * 0.4)
    }
    
    // Check for keywords
    if (rubric.keywords?.length > 0) {
      const keywordMatches = rubric.keywords.filter((keyword: string) =>
        answer.toLowerCase().includes(keyword.toLowerCase())
      ).length
      score += Math.floor((keywordMatches / rubric.keywords.length) * question.maxScore * 0.3)
    }
  }

  return {
    correctness: score >= question.maxScore * 0.8 ? 'Correct' : 
                score >= question.maxScore * 0.4 ? 'Partially Correct' : 'Incorrect',
    score: Math.min(score, question.maxScore),
    rationale: 'Automated fallback grading due to AI service unavailability',
    suggestions: ['Please review your answer and ensure it addresses all aspects of the question'],
    flaggedIssues: [],
  }
}

export async function checkForToxicity(text: string): Promise<string[]> {
  try {
    const response = await hf.textClassification({
      model: 'unitary/toxic-bert',
      inputs: text,
    })

    const flaggedIssues: string[] = []

    if (Array.isArray(response)) {
      response.forEach((result) => {
        if (result.score > 0.5) {
          flaggedIssues.push(`Toxicity detected: ${result.label}`)
        }
      })
    }

    return flaggedIssues
  } catch (error) {
    console.error('Toxicity check failed:', error)
    return [] // Fail silently
  }
}

export async function checkForPII(text: string): Promise<string[]> {
  const piiPatterns = [
    { pattern: /\b\d{3}-\d{2}-\d{4}\b/, type: 'Potential SSN detected' },
    { pattern: /\b\d{4}[-\s]?\d{4}[-\s]?\d{4}[-\s]?\d{4}\b/, type: 'Potential credit card number detected' },
    { pattern: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/, type: 'Email address detected' },
    { pattern: /\b\d{3}[-.\s]?\d{3}[-.\s]?\d{4}\b/, type: 'Phone number detected' },
    { pattern: /\b\d{1,5}\s+\w+\s+\w+\s+(?:Street|St|Avenue|Ave|Road|Rd|Drive|Dr|Lane|Ln|Boulevard|Blvd)\b/i, type: 'Physical address detected' },
  ]

  const flaggedIssues: string[] = []
  
  piiPatterns.forEach(({ pattern, type }) => {
    if (pattern.test(text)) {
      flaggedIssues.push(type)
    }
  })

  return flaggedIssues
}

/**
 * Generate overall assessment feedback by analyzing all question responses
 */
export async function generateOverallFeedback(
  assignmentTitle: string,
  questions: Array<{ prompt: string; type: string; maxScore: number }>,
  responses: Array<{
    answer: string
    score: number
    aiFeedback?: AIFeedback
    aiInterviewResult?: any
  }>,
  totalScore: number,
  maxTotalScore: number
): Promise<OverallFeedback> {
  try {
    const percentage = maxTotalScore > 0 ? Math.round((totalScore / maxTotalScore) * 100) : 0
    
    // Build summary of all questions and responses
    const questionSummaries = questions.map((q, idx) => {
      const response = responses[idx]
      const score = response?.score || 0
      const maxScore = q.maxScore
      const answerPreview = response?.answer ? response.answer.substring(0, 200) : 'No answer provided'
      
      let feedbackSummary = ''
      if (response?.aiFeedback) {
        feedbackSummary = `Feedback: ${response.aiFeedback.rationale}. Strengths: ${response.aiFeedback.insights?.strengths?.join(', ') || 'None'}. Weaknesses: ${response.aiFeedback.insights?.weaknesses?.join(', ') || 'None'}.`
      } else if (response?.aiInterviewResult) {
        feedbackSummary = `Interview Feedback: ${response.aiInterviewResult.detailedFeedback}. Communication: ${response.aiInterviewResult.evaluation.communication}/10, Technical: ${response.aiInterviewResult.evaluation.technicalKnowledge}/10, Problem Solving: ${response.aiInterviewResult.evaluation.problemSolving}/10.`
      }
      
      return `Question ${idx + 1} (${q.type}, ${maxScore} pts):
Type: ${q.type}
Prompt: ${q.prompt.substring(0, 300)}
Answer: ${answerPreview}
Score: ${score}/${maxScore}
${feedbackSummary}`
    }).join('\n\n')

    // Try to get prompt from database first (ensures updated prompts are used)
    let prompt: string
    try {
      const { getPrompt } = await import('@/lib/promptService')
      prompt = await getPrompt('overall_feedback_prompt', {
        assignmentTitle,
        totalScore: String(totalScore),
        maxTotalScore: String(maxTotalScore),
        percentage: String(percentage),
        questionSummaries,
      })
      console.log('✅ Using overall feedback prompt from database (updated prompts will be used)')
    } catch (error) {
      console.warn('⚠️ Failed to load overall feedback prompt from database, using default:', error)
      prompt = `You are an expert assessment evaluator. Analyze the complete assessment submission and provide comprehensive overall feedback.

ASSESSMENT: ${assignmentTitle}
TOTAL SCORE: ${totalScore}/${maxTotalScore} (${percentage}%)

QUESTION-BY-QUESTION BREAKDOWN:
${questionSummaries}

Please provide overall assessment feedback in the following JSON format (no additional text):
{
  "userFeedback": "A constructive, encouraging message for the candidate (2-3 sentences). Focus on what they did well and areas for improvement.",
  "hrSummary": "A detailed paragraph (5-8 sentences) for HR/recruiters evaluating the candidate. Include: overall performance assessment, key strengths demonstrated, areas that need improvement, technical competency level, communication skills (if applicable), problem-solving ability, and hiring recommendation signal.",
  "strengths": ["strength1", "strength2", "strength3", "strength4", "strength5"],
  "weaknesses": ["weakness1", "weakness2", "weakness3"],
  "recommendations": ["recommendation1", "recommendation2", "recommendation3", "recommendation4"],
  "overallScore": ${percentage}
}

JSON Response:`
    }

    console.log('Generating overall assessment feedback...')
    const t0 = Date.now()
    const generatedText = await generateTextWithHF(prompt)
    const durationMs = Date.now() - t0
    console.log(`Overall feedback generation durationMs: ${durationMs}`)

    // Parse the response
    let cleaned = generatedText.trim()
    cleaned = cleaned.replace(/```json\n?/g, '').replace(/```\n?/g, '')
    
    const jsonMatch = cleaned.match(/\{[\s\S]*\}/)
    if (!jsonMatch) {
      console.warn('No JSON found in overall feedback response:', generatedText.substring(0, 200))
      throw new Error('No JSON found in response')
    }

    const parsed = JSON.parse(jsonMatch[0])
    
    // Validate and normalize
    const overallFeedback: OverallFeedback = {
      userFeedback: typeof parsed.userFeedback === 'string' && parsed.userFeedback.trim() 
        ? parsed.userFeedback.trim() 
        : `You scored ${percentage}% on this assessment. ${percentage >= 80 ? 'Excellent work!' : percentage >= 60 ? 'Good effort!' : 'Keep practicing and reviewing the material.'}`,
      hrSummary: typeof parsed.hrSummary === 'string' && parsed.hrSummary.trim()
        ? parsed.hrSummary.trim()
        : `Candidate scored ${percentage}% (${totalScore}/${maxTotalScore}). Performance analysis: ${percentage >= 80 ? 'Strong' : percentage >= 60 ? 'Moderate' : 'Needs improvement'}.`,
      strengths: Array.isArray(parsed.strengths) && parsed.strengths.length > 0
        ? parsed.strengths.filter((s: any) => typeof s === 'string' && s.trim()).slice(0, 10)
        : percentage >= 60 ? ['Demonstrated understanding of core concepts'] : [],
      weaknesses: Array.isArray(parsed.weaknesses) && parsed.weaknesses.length > 0
        ? parsed.weaknesses.filter((w: any) => typeof w === 'string' && w.trim()).slice(0, 10)
        : percentage < 80 ? ['Areas for improvement identified'] : [],
      recommendations: Array.isArray(parsed.recommendations) && parsed.recommendations.length > 0
        ? parsed.recommendations.filter((r: any) => typeof r === 'string' && r.trim()).slice(0, 10)
        : ['Continue practicing and building on current knowledge'],
      overallScore: Math.min(Math.max(Math.round(Number(parsed.overallScore) || percentage), 0), 100),
    }

    return overallFeedback
  } catch (error) {
    console.error('Error generating overall feedback:', error)
    // Return fallback feedback
    const percentage = maxTotalScore > 0 ? Math.round((totalScore / maxTotalScore) * 100) : 0
    return {
      userFeedback: `You scored ${percentage}% on this assessment. ${percentage >= 80 ? 'Excellent work! Keep up the great effort.' : percentage >= 60 ? 'Good effort! There\'s room for improvement in some areas.' : 'Keep practicing and reviewing the material to improve your understanding.'}`,
      hrSummary: `Candidate scored ${percentage}% (${totalScore}/${maxTotalScore} points) on the assessment "${assignmentTitle}". ${percentage >= 80 ? 'Strong performance indicating solid understanding of the material.' : percentage >= 60 ? 'Moderate performance with some areas needing attention.' : 'Performance indicates significant gaps in understanding that should be addressed.'} Review individual question feedback for detailed analysis.`,
      strengths: percentage >= 60 ? ['Completed all questions', 'Demonstrated effort'] : [],
      weaknesses: percentage < 80 ? ['Some concepts need reinforcement'] : [],
      recommendations: ['Review feedback for each question', 'Focus on areas with lower scores', 'Practice similar problems'],
      overallScore: percentage,
    }
  }
}