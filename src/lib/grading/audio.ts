import { AppError } from '@/utils/errorHandler'
import { downloadAudioFromS3 } from '@/lib/s3Client'
import logger from '@/lib/logger'
import { gradeTextQuestion } from './text'

export async function gradeAudioQuestion(question: any, audioUrl: string): Promise<{ score: number; aiFeedback: any }> {
  if (!audioUrl) {
    return {
      score: 0,
      aiFeedback: {
        correctness: 'Incorrect',
        score: 0,
        rationale: 'No audio response provided',
        suggestions: ['Please record an audio response'],
        flaggedIssues: [],
      },
    }
  }

  try {
    const transcription = await transcribeAudio(audioUrl)

    if (!transcription) {
      return {
        score: 0,
        aiFeedback: {
          correctness: 'Incorrect',
          score: 0,
          rationale: 'Could not transcribe audio',
          suggestions: ['Please ensure your audio is clear and try again'],
          flaggedIssues: [],
        },
      }
    }

    const textQuestion = {
      ...question,
      prompt: `${question.prompt}\n\n[Audio Response Transcription: ${transcription}]`,
    }

    const result = await gradeTextQuestion(textQuestion, transcription)

    return {
      score: result.score,
      aiFeedback: {
        ...result.aiFeedback,
        transcription,
      },
    }
  } catch (error) {
    logger.error('Error grading audio', { error })
    return {
      score: 0,
      aiFeedback: {
        correctness: 'Incorrect',
        score: 0,
        rationale: 'Error occurred during audio processing',
        suggestions: ['Please try recording again'],
        flaggedIssues: [],
      },
    }
  }
}

async function transcribeAudio(audioUrl: string): Promise<string | null> {
  try {
    const OPENAI_API_KEY = process.env.OPENAI_API_KEY

    if (!OPENAI_API_KEY) {
      logger.error('OPENAI_API_KEY is not configured. Cannot transcribe audio.')
      throw new AppError('OpenAI API key is not configured. Audio transcription requires OPENAI_API_KEY.', 500)
    }

    let audioBuffer: Buffer
    try {
      audioBuffer = await downloadAudioFromS3(audioUrl)
    } catch (error) {
      logger.error('Error downloading audio from S3', { error })
      throw new AppError(`Failed to download audio file: ${(error as Error).message}`, 500)
    }

    try {
      const boundary = `----formdata-${Date.now()}-${Math.random().toString(36).substring(2)}`
      const formDataParts: Buffer[] = []

      formDataParts.push(Buffer.from(`--${boundary}\r\n`))
      formDataParts.push(Buffer.from(`Content-Disposition: form-data; name=\"file\"; filename=\"audio.webm\"\r\n`))
      formDataParts.push(Buffer.from(`Content-Type: audio/webm\r\n\r\n`))
      formDataParts.push(audioBuffer)
      formDataParts.push(Buffer.from(`\r\n`))

      formDataParts.push(Buffer.from(`--${boundary}\r\n`))
      formDataParts.push(Buffer.from(`Content-Disposition: form-data; name=\"model\"\r\n\r\n`))
      formDataParts.push(Buffer.from(`whisper-1\r\n`))

      formDataParts.push(Buffer.from(`--${boundary}\r\n`))
      formDataParts.push(Buffer.from(`Content-Disposition: form-data; name=\"language\"\r\n\r\n`))
      formDataParts.push(Buffer.from(`en\r\n`))

      formDataParts.push(Buffer.from(`--${boundary}--\r\n`))

      const formDataBuffer = Buffer.concat(formDataParts)

      const response = await fetch('https://api.openai.com/v1/audio/transcriptions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${OPENAI_API_KEY}`,
          'Content-Type': `multipart/form-data; boundary=${boundary}`,
        },
        body: formDataBuffer,
      })

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: { message: 'Unknown error' } }))
        throw new AppError(`OpenAI Whisper API error: ${errorData.error?.message || 'Unknown error'}`, response.status)
      }

      const data = await response.json()
      return data.text || null
    } catch (error) {
      if (error instanceof AppError) {
        throw error
      }
      logger.error('Error calling OpenAI Whisper API', { error })
      throw new AppError(`Failed to transcribe audio: ${(error as Error).message}`, 500)
    }
  } catch (error) {
    logger.error('Error transcribing audio', { error })
    if (error instanceof AppError) {
      throw error
    }
    return null
  }
}


