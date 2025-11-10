import { AppError } from '@/utils/errorHandler'
import { logWarn } from '@/lib/logging'

const OPENAI_API_KEY = process.env.OPENAI_API_KEY
const OPENAI_REALTIME_API_URL = 'https://api.openai.com/v1/realtime'

export interface RealtimeSessionConfig {
  model?: string
  instructions?: string
  voice?: string
  input_audio_format?: string
  output_audio_format?: string
  temperature?: number
  max_response_output_tokens?: number
}

export interface RealtimeEvent {
  type: string
  event_id?: string
  created?: number
  item_id?: string
  item?: any
  delta?: any
  content?: any
  transcript?: string
  audio?: string
  error?: any
}

/**
 * Create a session for OpenAI Realtime API
 * Returns session details and connection URL
 */
export async function createRealtimeSession(config: RealtimeSessionConfig = {}): Promise<{
  sessionId: string
  clientSecret: string
}> {
  if (!OPENAI_API_KEY) {
    throw new AppError('OPENAI_API_KEY is not configured. Please set it in your environment variables.', 500)
  }

  try {
    const response = await fetch(`${OPENAI_REALTIME_API_URL}/sessions`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${OPENAI_API_KEY}`,
        'Content-Type': 'application/json',
        'OpenAI-Beta': 'realtime=v1',
      },
      body: JSON.stringify({
        model: config.model || 'gpt-4o-realtime-preview-2024-10-01',
        voice: config.voice || 'alloy',
        instructions: config.instructions || '',
        input_audio_format: config.input_audio_format || 'pcm16',
        output_audio_format: config.output_audio_format || 'pcm16',
        temperature: config.temperature ?? 0.8,
        max_response_output_tokens: config.max_response_output_tokens ?? 4096,
      }),
    })

    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: { message: 'Unknown error' } }))
      throw new AppError(`Failed to create Realtime session: ${error.error?.message || 'Unknown error'}`, response.status)
    }

    const data = await response.json()
    return {
      sessionId: data.id,
      clientSecret: data.client_secret.value,
    }
  } catch (error: any) {
    if (error instanceof AppError) {
      throw error
    }
    throw new AppError(`Failed to create Realtime session: ${error.message}`, 500)
  }
}

/**
 * Generate system prompt for AI Interview based on interview type and custom prompt
 */
export async function generateInterviewSystemPrompt(
  interviewType: 'technical' | 'behavioral' | 'mixed' | 'custom',
  customPrompt?: string,
  questionPrompt?: string
): Promise<string> {
  // For custom interviews, use the provided custom prompt
  if (interviewType === 'custom' && customPrompt) {
    return customPrompt + (questionPrompt ? `\n\nContext: ${questionPrompt}` : '')
  }

  // Try to get prompt from database
  try {
    const { getPrompt } = await import('@/lib/promptService')
    const promptType = `ai_interview_${interviewType}` as any
    return await getPrompt(promptType, {
      questionPrompt: questionPrompt || '',
    })
  } catch (error) {
    logWarn('Failed to load interview prompt from database, using default', { error })
    // Fallback to default prompts
    const basePrompts = {
      technical: `You are a technical interviewer conducting a technical interview. Your role is to:
- Ask relevant technical questions based on the candidate's background
- Assess their technical knowledge and problem-solving skills
- Provide constructive feedback
- Keep the conversation professional and engaging
- Adapt questions based on the candidate's responses

${questionPrompt ? `Context: ${questionPrompt}` : ''}

Keep responses concise and natural. Ask one question at a time and wait for the candidate's response before moving to the next question.`,

      behavioral: `You are a behavioral interviewer conducting a behavioral interview. Your role is to:
- Ask questions about past experiences, challenges, and achievements
- Assess communication skills, teamwork, leadership, and problem-solving abilities
- Use STAR method (Situation, Task, Action, Result) to guide responses
- Keep the conversation professional and engaging
- Show empathy and create a comfortable environment

${questionPrompt ? `Context: ${questionPrompt}` : ''}

Keep responses concise and natural. Ask one question at a time and wait for the candidate's response before moving to the next question.`,

      mixed: `You are conducting a mixed interview covering both technical and behavioral aspects. Your role is to:
- Balance technical questions with behavioral questions
- Assess both technical knowledge and soft skills
- Keep the conversation professional and engaging
- Provide constructive feedback throughout

${questionPrompt ? `Context: ${questionPrompt}` : ''}

Keep responses concise and natural. Ask one question at a time and wait for the candidate's response before moving to the next question.`,

      custom: customPrompt || `You are conducting a custom interview. ${questionPrompt ? `Context: ${questionPrompt}` : ''}`,
    }

    return basePrompts[interviewType] || basePrompts.mixed
  }
}

/**
 * Generate feedback from interview transcript
 */
export async function generateInterviewFeedback(
  transcript: string,
  interviewType: 'technical' | 'behavioral' | 'mixed' | 'custom',
  duration: number
): Promise<{
  userFeedback: string
  detailedFeedback: string
  evaluation: {
    communication: number
    technicalKnowledge: number
    problemSolving: number
    overallScore: number
  }
}> {
  if (!OPENAI_API_KEY) {
    throw new AppError('OPENAI_API_KEY is not configured', 500)
  }

  try {
    // Try to get prompt from database
    let prompt: string
    try {
      const { getPrompt } = await import('@/lib/promptService')
      prompt = await getPrompt('ai_interview_feedback', {
        interviewType,
        duration: String(Math.round(duration / 60)),
        transcript,
      })
    } catch (error) {
      logWarn('Failed to load interview feedback prompt from database, using default', { error })
      prompt = `You are an expert interviewer analyzing a candidate's interview transcript. Analyze the following interview transcript and provide feedback.

Interview Type: ${interviewType}
Duration: ${Math.round(duration / 60)} minutes
Transcript:
${transcript}

Please provide:
1. A brief one-line feedback for the candidate (userFeedback) - Keep it encouraging and constructive
2. A detailed analysis for HR/Admin (detailedFeedback) - Include strengths, areas for improvement, and specific examples
3. Evaluation scores (0-10 scale):
   - communication: Assess clarity, articulation, and engagement
   - technicalKnowledge: Assess technical understanding and accuracy (for technical/mixed interviews)
   - problemSolving: Assess analytical thinking and solution approach
   - overallScore: Overall assessment

Return your response as a JSON object with this exact structure:
{
  "userFeedback": "Brief one-line feedback",
  "detailedFeedback": "Detailed multi-paragraph analysis",
  "evaluation": {
    "communication": 8,
    "technicalKnowledge": 7,
    "problemSolving": 8,
    "overallScore": 7
  }
}`
    }

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${OPENAI_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'gpt-4o',
        messages: [
          {
            role: 'system',
            content: 'You are an expert interviewer providing detailed feedback. Always respond with valid JSON only.',
          },
          {
            role: 'user',
            content: prompt,
          },
        ],
        temperature: 0.7,
        response_format: { type: 'json_object' },
      }),
    })

    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: { message: 'Unknown error' } }))
      throw new AppError(`Failed to generate feedback: ${error.error?.message || 'Unknown error'}`, response.status)
    }

    const data = await response.json()
    const content = data.choices[0]?.message?.content

    if (!content) {
      throw new AppError('No content in feedback response', 500)
    }

    try {
      const feedback = JSON.parse(content)
      
      // Validate and normalize scores
      const evaluation = {
        communication: Math.max(0, Math.min(10, Math.round(feedback.evaluation?.communication || 5))),
        technicalKnowledge: Math.max(0, Math.min(10, Math.round(feedback.evaluation?.technicalKnowledge || 5))),
        problemSolving: Math.max(0, Math.min(10, Math.round(feedback.evaluation?.problemSolving || 5))),
        overallScore: Math.max(0, Math.min(10, Math.round(feedback.evaluation?.overallScore || 5))),
      }

      return {
        userFeedback: feedback.userFeedback || 'Thank you for completing the interview. We will review your responses and get back to you soon.',
        detailedFeedback: feedback.detailedFeedback || 'Analysis pending.',
        evaluation,
      }
    } catch (parseError) {
      logWarn('Failed to parse feedback JSON', { parseError })
      throw new AppError('Invalid feedback response format', 500)
    }
  } catch (error: any) {
    if (error instanceof AppError) {
      throw error
    }
    throw new AppError(`Failed to generate feedback: ${error.message}`, 500)
  }
}

