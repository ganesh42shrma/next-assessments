import connectDB from '@/lib/db'
import Submission from '@/models/Submission'
import Question from '@/models/Question'
import { gradeResponse, checkForToxicity, checkForPII, createGradingPrompt } from '@/lib/aiEvaluator'
import { submitCodeAndWait, getLanguageId, getSubmissionScore, wrapCodeForExecution } from '@/lib/judge0Client'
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
          const promptUsed = createGradingPrompt(question, response.answer)
          submission.responses[i].aiInput = {
            model: process.env.HUGGINGFACE_MODEL || 'codellama/CodeLlama-7b-Instruct-hf',
            prompt: promptUsed,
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

    // Update submission
    submission.totalScore = totalScore
    submission.maxTotalScore = maxTotalScore
    submission.feedbackGenerated = true
    await submission.save()

    return {
      submission,
      totalScore,
      maxTotalScore,
      percentage: maxTotalScore > 0 ? Math.round((totalScore / maxTotalScore) * 100) : 0,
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
        // Note: stdin is only used for Python (via Pyodide testCase), not for other languages
        const { wrappedCode, processedStdin } = wrapCodeForExecution(
          codeToGrade,
          language,
          testCase.input || ''
        )
        
        // Only pass stdin for Python - Judge0-CE doesn't support stdin
        const stdinForExecution = language === 'python' ? processedStdin : undefined
        
        const result = await submitCodeAndWait(
          wrappedCode,
          languageId,
          stdinForExecution,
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
    // This is a placeholder implementation
    // In a real app, you'd use a service like:
    // - OpenAI Whisper API
    // - Google Speech-to-Text
    // - AWS Transcribe
    
    // For now, return a mock transcription
    return "This is a mock transcription of the audio response. In a real implementation, this would be the actual transcribed text from the audio file."
  } catch (error) {
    console.error('Error transcribing audio:', error)
    return null
  }
}
