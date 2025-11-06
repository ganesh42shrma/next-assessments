import connectDB from '@/lib/db'
import Submission from '@/models/Submission'
import Question from '@/models/Question'
import { gradeResponse, checkForToxicity, checkForPII, createGradingPrompt, generateOverallFeedback } from '@/lib/aiEvaluator'
import { submitCodeAndWait, getLanguageId, getSubmissionScore, wrapCodeForExecution } from '@/lib/judge0Client'
import { generateInterviewFeedback } from '@/lib/openaiRealtime'
import { downloadAudioFromS3 } from '@/lib/s3Client'
import { AppError } from '@/utils/errorHandler'

export async function gradeSubmission(submissionId: string) {
  try {
    await connectDB()

    const submission = await Submission.findById(submissionId)
      .populate('assignment', 'title duration')
      .populate('user', 'name email')

    if (!submission) {
      throw new AppError('Submission not found', 404)
    }

    if (submission.feedbackGenerated) {
      throw new AppError('Submission already graded', 400)
    }

    // Get all questions for this submission
    const questionIds = submission.responses.map((r: any) => r.questionId)
    const questions = await Question.find({ _id: { $in: questionIds } })

    const questionMap = new Map(questions.map(q => [q._id.toString(), q]))

    let totalScore = 0
    // Calculate maxTotalScore from questions if not set
    const maxTotalScore = submission.maxTotalScore || questions.reduce((sum, q) => sum + q.maxScore, 0)

    // Grade each response
    for (let i = 0; i < submission.responses.length; i++) {
      const response = submission.responses[i]
      const question = questionMap.get(response.questionId.toString())

      console.log(`\n=== Grading Question ${i + 1} ===`)
      console.log(`Question ID: ${response.questionId}`)
      console.log(`Question Type: ${question?.type}`)
      console.log(`Answer: "${response.answer}"`)

      if (!question) {
        console.error(`Question not found for response ${i}`)
        continue
      }

      let score = 0
      let aiFeedback = null
      let judge0Result = null

      try {
        switch (question.type) {
          case 'mcq':
            console.log(`MCQ Answer Key: "${question.answerKey}"`)
            score = gradeMCQ(question, response.answer)
            console.log(`MCQ Score: ${score}/${question.maxScore}`)
            break

          case 'code':
            console.log(`Grading code question...`)
            const codeResult = await gradeCode(question, response.answer)
            score = codeResult.score
            judge0Result = codeResult.judge0Result
            aiFeedback = codeResult.aiFeedback || null
            console.log(`Code Score: ${score}/${question.maxScore}`)
            break

          case 'short':
          case 'scenario':
            console.log(`Grading text question...`)
            const textResult = await gradeText(question, response.answer)
            score = textResult.score
            aiFeedback = textResult.aiFeedback
            console.log(`Text Score: ${score}/${question.maxScore}`)
            break

          case 'audio':
            console.log(`Grading audio question...`)
            const audioResult = await gradeAudio(question, response.answer)
            score = audioResult.score
            aiFeedback = audioResult.aiFeedback
            console.log(`Audio Score: ${score}/${question.maxScore}`)
            break

          case 'ai-interview':
            console.log(`Grading AI Interview question...`)
            const interviewResult = await gradeAIInterview(question, response.answer)
            score = interviewResult.score
            // AI Interview results are stored in aiInterviewResult, not aiFeedback
            if (interviewResult.aiInterviewResult) {
              submission.responses[i].aiInterviewResult = interviewResult.aiInterviewResult as any
            }
            console.log(`AI Interview Score: ${score}/${question.maxScore}`)
            break

          default:
            console.error(`Unknown question type: ${question.type}`)
            score = 0
        }

        // Update response with grading results (mutate subdocument to preserve required fields like questionId)
        submission.responses[i].score = score
        // Only set if available to avoid overwriting with null
        if (aiFeedback !== null) {
          submission.responses[i].aiFeedback = aiFeedback as any
        }
        if (judge0Result !== null) {
          submission.responses[i].judge0Result = judge0Result as any
        }

        // Persist AI input metadata for HR visibility (model + prompt)
        if (question.type === 'short' || question.type === 'scenario' || question.type === 'audio' || question.type === 'code') {
          const promptUsed = await createGradingPrompt(question, response.answer)
          submission.responses[i].aiInput = {
            model: process.env.HUGGINGFACE_MODEL || 'codellama/CodeLlama-7b-Instruct-hf',
            prompt: String(promptUsed),
          } as any
        }

        totalScore += score
      } catch (error) {
        console.error(`Error grading question ${question._id}:`, error)
        // Keep score as 0 for failed grading
      }
    }
    
    console.log(`\n=== Grading Summary ===`)
    console.log(`Total Score: ${totalScore}/${maxTotalScore}`)

    // Generate overall assessment feedback
    let overallFeedback = null
    try {
      console.log('Generating overall assessment feedback...')
      const assignmentTitle = (submission.assignment as any)?.title || 'Assessment'
      
      // Match questions with responses by questionId to ensure correct ordering
      const questionData: Array<{ prompt: string; type: string; maxScore: number }> = []
      const responseData: Array<{
        answer: string
        score: number
        aiFeedback?: any
        aiInterviewResult?: any
      }> = []
      
      for (const response of submission.responses) {
        const question = questionMap.get(response.questionId.toString())
        if (question) {
          questionData.push({
            prompt: question.prompt || '',
            type: question.type || 'unknown',
            maxScore: question.maxScore || 0,
          })
          responseData.push({
            answer: response.answer || '',
            score: response.score || 0,
            aiFeedback: response.aiFeedback || undefined,
            aiInterviewResult: response.aiInterviewResult || undefined,
          })
        }
      }
      
      overallFeedback = await generateOverallFeedback(
        assignmentTitle,
        questionData,
        responseData,
        totalScore,
        maxTotalScore
      )
      console.log('Overall feedback generated successfully')
    } catch (error) {
      console.error('Error generating overall feedback:', error)
      // Continue without overall feedback - it's not critical
    }

    // Update submission
    submission.totalScore = totalScore
    submission.maxTotalScore = maxTotalScore
    submission.feedbackGenerated = true
    if (overallFeedback) {
      submission.overallFeedback = overallFeedback as any
    }
    await submission.save()

    return {
      submission,
      totalScore,
      maxTotalScore,
      percentage: maxTotalScore > 0 ? Math.round((totalScore / maxTotalScore) * 100) : 0,
      overallFeedback,
    }
  } catch (error) {
    console.error('Error in grading service:', error)
    throw error
  }
}

function gradeMCQ(question: any, answer: string): number {
  if (!question.answerKey || !answer) {
    return 0
  }

  // Normalize answers for comparison
  const normalizedAnswer = answer.trim().toLowerCase()
  const normalizedKey = question.answerKey.trim().toLowerCase()

  return normalizedAnswer === normalizedKey ? question.maxScore : 0
}

async function gradeCode(question: any, answer: string): Promise<{ score: number; judge0Result: any; aiFeedback?: any }> {
  if (!answer.trim()) {
    return { score: 0, judge0Result: null }
  }

  try {
    // Parse answer - could be JSON for multi-language or plain string for legacy
    let codeToGrade = answer
    let language = question.language || 'python'
    
    try {
      const parsed = JSON.parse(answer)
      if (parsed && parsed.language && parsed.code) {
        codeToGrade = parsed.code
        language = parsed.language
      }
    } catch {
      // If parsing fails, treat as plain string (legacy format)
    }

    console.log(`Grading code in language: ${language}`)
    console.log(`Code to grade: ${codeToGrade.substring(0, 100)}...`)

    const languageId = getLanguageId(language)
    
    // Get per-language config and test cases
    let testCases: Array<{ input?: string; expectedOutput?: string; isHidden?: boolean }> = []
    let langConfig: any = null
    if (question.codeConfigs && question.codeConfigs.length > 0) {
      langConfig = question.codeConfigs.find((cfg: any) => cfg.language === language)
      if (langConfig && langConfig.testCases) {
        testCases = langConfig.testCases
      }
    }

    // If no test cases found, fall back to legacy expectedOutput comparison
    if (testCases.length === 0) {
      let expectedOutput = question.answerKey
      if (question.codeConfigs && question.codeConfigs.length > 0) {
        try {
          const answerKeyByLang = JSON.parse(question.answerKey || '{}')
          expectedOutput = answerKeyByLang[language] || question.answerKey
        } catch {
          // If answerKey is not JSON, use as-is
        }
      }

      const result = await submitCodeAndWait(codeToGrade, languageId, undefined, expectedOutput)
      const score = getSubmissionScore(result, expectedOutput) * question.maxScore

      return {
        score: Math.round(score),
        judge0Result: {
          status: {
            id: result.status.id,
            description: result.status.description,
          },
          stdout: result.stdout,
          stderr: result.stderr,
          compile_output: result.compile_output,
          time: result.time,
          memory: result.memory,
        },
      }
    }

    // Run all test cases
    console.log(`Discovered ${testCases.length} test case(s) for language=${language}`)
    if (testCases.length > 0) {
      const preview = testCases.slice(0, 3).map((t, i) => ({ i, input: (t.input || '').slice(0, 40), expected: (t.expectedOutput || '').slice(0, 40), hidden: t.isHidden }))
      console.log('Test preview:', preview)
    }
    let passedTests = 0
    const totalTests = testCases.length
    const testResults: Array<{ pass: boolean; stdout?: string; stderr?: string; time?: string }> = []

    for (const testCase of testCases) {
      try {
        // Wrap the code for execution
        // Judge0 Cloud API supports stdin for all languages
        const { wrappedCode, processedStdin } = wrapCodeForExecution(
          codeToGrade,
          language,
          testCase.input || ''
        )
        
        // Pass stdin for all languages - Judge0 Cloud API supports it
        const result = await submitCodeAndWait(
          wrappedCode,
          languageId,
          processedStdin,
          testCase.expectedOutput
        )
        
        const pass = getSubmissionScore(result, testCase.expectedOutput) === 1
        if (pass) passedTests++
        // Log Judge0 raw outputs for observability
        console.log(`Judge0 result for test ${testResults.length}: status=${result.status?.description} time=${result.time}`)
        if (!pass) {
          console.log(`  stdout: ${(result.stdout || '').slice(0, 120)}`)
          console.log(`  stderr: ${(result.stderr || result.compile_output || '').slice(0, 120)}`)
          console.log(`  expected: ${(testCase.expectedOutput || '').slice(0, 120)}`)
        }
        
        testResults.push({
          pass,
          stdout: result.stdout,
          stderr: result.stderr,
          time: result.time,
        })
      } catch (error) {
        console.error(`Error running test case:`, error)
        testResults.push({
          pass: false,
          stderr: 'Test execution failed',
        })
      }
    }

    // Calculate score based on passed tests
    const score = totalTests > 0 ? (passedTests / totalTests) * question.maxScore : 0

    // Use the last test result or first failed result for judge0Result display
    const lastResult = testResults[testResults.length - 1] || testResults.find(r => !r.pass) || testResults[0]
    const judge0Result = {
      status: {
        id: passedTests === 0 ? 4 : passedTests === totalTests ? 3 : 4, // 3 = Accepted, 4 = Wrong Answer
        description: passedTests === 0 ? 'Wrong Answer' : passedTests === totalTests ? 'Accepted' : `Partial (${passedTests}/${totalTests})`,
      },
      stdout: lastResult?.stdout,
      stderr: lastResult?.stderr,
      compile_output: lastResult?.stderr,
      time: lastResult?.time,
      memory: undefined,
      passedTests,
      totalTests,
    }

    // Generate AI feedback for code questions (excluding MCQ)
    let aiFeedback = null
    try {
      // Build richer prompt including reference solution if available
      let expectedSolution: string | undefined
      try {
        const keyByLang = JSON.parse(question.answerKey || '{}')
        expectedSolution = keyByLang[language]
      } catch {}

      const baseQuestion = typeof (question as any)?.toObject === 'function' ? (question as any).toObject() : question
      const augmentedQuestion = {
        ...baseQuestion,
        // Ensure required fields exist for AI grader
        type: baseQuestion?.type || 'code',
        maxScore: typeof baseQuestion?.maxScore === 'number' ? baseQuestion.maxScore : (Number(baseQuestion?.maxScore) || 0),
        rubric: baseQuestion?.rubric || {},
        prompt: `${baseQuestion?.prompt || ''}\n\nPlease review the candidate's code and provide actionable improvements and key takeaways.${expectedSolution ? `\n\nReference solution for comparison (do not copy, use for critique):\n\n\`\`\`\n${expectedSolution}\n\`\`\`` : ''}`,
      }
      const aiResult = await gradeResponse(augmentedQuestion as any, codeToGrade)
      aiFeedback = aiResult
    } catch (error) {
      console.error('Error generating AI feedback for code:', error)
      // Continue without AI feedback if it fails
    }

    return {
      score: Math.round(score),
      judge0Result,
      aiFeedback,
    }
  } catch (error) {
    console.error('Error grading code:', error)
    return {
      score: 0,
      judge0Result: {
        status: { id: 6, description: 'Runtime Error' },
        stderr: 'Failed to execute code',
      },
    }
  }
}

async function gradeText(question: any, answer: string): Promise<{ score: number; aiFeedback: any }> {
  if (!answer.trim()) {
    return {
      score: 0,
      aiFeedback: {
        correctness: 'Incorrect',
        score: 0,
        rationale: 'No answer provided',
        suggestions: ['Please provide a response to the question'],
        flaggedIssues: [],
      },
    }
  }

  try {
    // Check for toxicity and PII
    const [toxicityIssues, piiIssues] = await Promise.all([
      checkForToxicity(answer),
      checkForPII(answer),
    ])

    const flaggedIssues = [...toxicityIssues, ...piiIssues]

    // Grade with AI
    const aiFeedback = await gradeResponse(question, answer)

    // Adjust score based on flagged issues
    let adjustedScore = aiFeedback.score
    if (flaggedIssues.length > 0) {
      adjustedScore = Math.max(0, adjustedScore * 0.5) // Reduce score by 50% for flagged content
    }

    return {
      score: Math.round(adjustedScore),
      aiFeedback: {
        ...aiFeedback,
        flaggedIssues,
      },
    }
  } catch (error) {
    console.error('Error grading text:', error)
    return {
      score: 0,
      aiFeedback: {
        correctness: 'Incorrect',
        score: 0,
        rationale: 'Error occurred during grading',
        suggestions: ['Please try again or contact support'],
        flaggedIssues: [],
      },
    }
  }
}

async function gradeAudio(question: any, audioUrl: string): Promise<{ score: number; aiFeedback: any }> {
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
    // For now, we'll transcribe the audio using a simple approach
    // In a real implementation, you'd use a service like Whisper API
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

    // Grade the transcription
    const textQuestion = {
      ...question,
      prompt: `${question.prompt}\n\n[Audio Response Transcription: ${transcription}]`,
    }

    const result = await gradeText(textQuestion, transcription)
    
    return {
      score: result.score,
      aiFeedback: {
        ...result.aiFeedback,
        transcription,
      },
    }
  } catch (error) {
    console.error('Error grading audio:', error)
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
      console.error('OPENAI_API_KEY is not configured. Cannot transcribe audio.')
      throw new AppError('OpenAI API key is not configured. Audio transcription requires OPENAI_API_KEY.', 500)
    }

    // Download audio from S3
    let audioBuffer: Buffer
    try {
      audioBuffer = await downloadAudioFromS3(audioUrl)
    } catch (error) {
      console.error('Error downloading audio from S3:', error)
      throw new AppError(`Failed to download audio file: ${(error as Error).message}`, 500)
    }

    // Transcribe using OpenAI Whisper API
    try {
      // Construct multipart/form-data manually for Node.js compatibility
      const boundary = `----formdata-${Date.now()}-${Math.random().toString(36).substring(2)}`
      const formDataParts: Buffer[] = []
      
      // Add file field
      formDataParts.push(Buffer.from(`--${boundary}\r\n`))
      formDataParts.push(Buffer.from(`Content-Disposition: form-data; name="file"; filename="audio.webm"\r\n`))
      formDataParts.push(Buffer.from(`Content-Type: audio/webm\r\n\r\n`))
      formDataParts.push(audioBuffer)
      formDataParts.push(Buffer.from(`\r\n`))
      
      // Add model field
      formDataParts.push(Buffer.from(`--${boundary}\r\n`))
      formDataParts.push(Buffer.from(`Content-Disposition: form-data; name="model"\r\n\r\n`))
      formDataParts.push(Buffer.from(`whisper-1\r\n`))
      
      // Add language field
      formDataParts.push(Buffer.from(`--${boundary}\r\n`))
      formDataParts.push(Buffer.from(`Content-Disposition: form-data; name="language"\r\n\r\n`))
      formDataParts.push(Buffer.from(`en\r\n`))
      
      // Close boundary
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
      console.error('Error calling OpenAI Whisper API:', error)
      throw new AppError(`Failed to transcribe audio: ${(error as Error).message}`, 500)
    }
  } catch (error) {
    console.error('Error transcribing audio:', error)
    if (error instanceof AppError) {
      throw error
    }
    return null
  }
}

async function gradeAIInterview(question: any, answer: string): Promise<{ score: number; aiInterviewResult?: any }> {
  if (!answer.trim()) {
    return {
      score: 0,
      aiInterviewResult: {
        transcript: '',
        duration: 0,
        startedAt: new Date(),
        endedAt: new Date(),
        userFeedback: 'Interview not completed',
        detailedFeedback: 'No interview data recorded',
        evaluation: {
          communication: 0,
          technicalKnowledge: 0,
          problemSolving: 0,
          overallScore: 0,
        },
      },
    }
  }

  try {
    // Parse answer - should contain transcript and feedback
    let interviewData: any = {}
    try {
      interviewData = JSON.parse(answer)
    } catch {
      // Fallback: treat as plain transcript
      interviewData = { transcript: answer }
    }

    // If feedback already exists (from interview completion), use it
    if (interviewData.feedback) {
      const evaluation = interviewData.feedback.evaluation || {
        communication: 5,
        technicalKnowledge: 5,
        problemSolving: 5,
        overallScore: 5,
      }

      // Calculate score based on overallScore (0-10 scale, convert to maxScore scale)
      const score = Math.round((evaluation.overallScore / 10) * question.maxScore)

      return {
        score,
        aiInterviewResult: {
          transcript: interviewData.transcript || '',
          duration: interviewData.duration || 0,
          startedAt: interviewData.startedAt ? new Date(interviewData.startedAt) : new Date(),
          endedAt: interviewData.endedAt ? new Date(interviewData.endedAt) : new Date(),
          userFeedback: interviewData.feedback.userFeedback || 'Thank you for completing the interview.',
          detailedFeedback: interviewData.feedback.detailedFeedback || 'Analysis pending.',
          evaluation: {
            communication: Math.max(0, Math.min(10, Math.round(evaluation.communication || 5))),
            technicalKnowledge: Math.max(0, Math.min(10, Math.round(evaluation.technicalKnowledge || 5))),
            problemSolving: Math.max(0, Math.min(10, Math.round(evaluation.problemSolving || 5))),
            overallScore: Math.max(0, Math.min(10, Math.round(evaluation.overallScore || 5))),
          },
        },
      }
    }

    // If no feedback exists, generate it (fallback scenario)
    // This shouldn't happen normally as feedback is generated during interview
    const transcript = interviewData.transcript || answer
    const duration = interviewData.duration || 0

    // Generate feedback using OpenAI API
    try {
      const feedback = await generateInterviewFeedback(
        transcript,
        question.aiInterviewConfig?.interviewType || 'mixed',
        duration
      )

      const score = Math.round((feedback.evaluation.overallScore / 10) * question.maxScore)

      return {
        score,
        aiInterviewResult: {
          transcript,
          duration,
          startedAt: interviewData.startedAt ? new Date(interviewData.startedAt) : new Date(),
          endedAt: interviewData.endedAt ? new Date(interviewData.endedAt) : new Date(),
          userFeedback: feedback.userFeedback,
          detailedFeedback: feedback.detailedFeedback,
          evaluation: feedback.evaluation,
        },
      }
    } catch (feedbackError) {
      console.error('Error generating feedback in grading service:', feedbackError)
      // Fallback to default scores
      const evaluation = {
        communication: 5,
        technicalKnowledge: 5,
        problemSolving: 5,
        overallScore: 5,
      }

      const score = Math.round((evaluation.overallScore / 10) * question.maxScore)

      return {
        score,
        aiInterviewResult: {
          transcript,
          duration,
          startedAt: interviewData.startedAt ? new Date(interviewData.startedAt) : new Date(),
          endedAt: interviewData.endedAt ? new Date(interviewData.endedAt) : new Date(),
          userFeedback: 'Thank you for completing the interview. Feedback will be available shortly.',
          detailedFeedback: 'Interview completed. Analysis pending.',
          evaluation,
        },
      }
    }
  } catch (error) {
    console.error('Error grading AI Interview:', error)
    return {
      score: 0,
      aiInterviewResult: {
        transcript: '',
        duration: 0,
        startedAt: new Date(),
        endedAt: new Date(),
        userFeedback: 'Error processing interview',
        detailedFeedback: 'Failed to process interview data',
        evaluation: {
          communication: 0,
          technicalKnowledge: 0,
          problemSolving: 0,
          overallScore: 0,
        },
      },
    }
  }
}
