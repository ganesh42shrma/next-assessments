import { gradeResponse } from '@/lib/aiEvaluator'
import { submitCodeAndWait, getLanguageId, getSubmissionScore, wrapCodeForExecution } from '@/lib/judge0Client'
import logger from '@/lib/logger'

export async function gradeCodeQuestion(
  question: any,
  answer: string
): Promise<{ score: number; judge0Result: any; aiFeedback?: any }> {
  if (!answer.trim()) {
    return { score: 0, judge0Result: null }
  }

  try {
    let codeToGrade = answer
    let language = question.language || 'python'

    try {
      const parsed = JSON.parse(answer)
      if (parsed && parsed.language && parsed.code) {
        codeToGrade = parsed.code
        language = parsed.language
      }
    } catch {
      // Treat as plain string when parsing fails
    }

    logger.debug('Grading code submission', {
      language,
      codePreview: codeToGrade.substring(0, 100),
    })

    const languageId = getLanguageId(language)

    let testCases: Array<{ input?: string; expectedOutput?: string; isHidden?: boolean }> = []
    let langConfig: any = null
    if (question.codeConfigs && question.codeConfigs.length > 0) {
      langConfig = question.codeConfigs.find((cfg: any) => cfg.language === language)
      if (langConfig && langConfig.testCases) {
        testCases = langConfig.testCases
      }
    }

    if (testCases.length === 0) {
      let expectedOutput = question.answerKey
      if (question.codeConfigs && question.codeConfigs.length > 0) {
        try {
          const answerKeyByLang = JSON.parse(question.answerKey || '{}')
          expectedOutput = answerKeyByLang[language] || question.answerKey
        } catch {
          // Ignore parsing failures and use original answer key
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

    logger.debug('Discovered code test cases', {
      language,
      testCaseCount: testCases.length,
    })
    if (testCases.length > 0) {
      const preview = testCases
        .slice(0, 3)
        .map((t, i) => ({ i, input: (t.input || '').slice(0, 40), expected: (t.expectedOutput || '').slice(0, 40), hidden: t.isHidden }))
      logger.debug('Test case preview', { preview })
    }
    let passedTests = 0
    const totalTests = testCases.length
    const testResults: Array<{ pass: boolean; stdout?: string; stderr?: string; time?: string }> = []

    for (const testCase of testCases) {
      try {
        const { wrappedCode, processedStdin } = wrapCodeForExecution(codeToGrade, language, testCase.input || '')

        const result = await submitCodeAndWait(
          wrappedCode,
          languageId,
          processedStdin,
          testCase.expectedOutput
        )

        const pass = getSubmissionScore(result, testCase.expectedOutput) === 1
        if (pass) passedTests++
        logger.debug('Judge0 result for test case', {
          index: testResults.length,
          status: result.status?.description,
          time: result.time,
        })
        if (!pass) {
          logger.debug('Judge0 failure details', {
            stdoutPreview: (result.stdout || '').slice(0, 120),
            stderrPreview: (result.stderr || result.compile_output || '').slice(0, 120),
            expectedPreview: (testCase.expectedOutput || '').slice(0, 120),
          })
        }

        testResults.push({
          pass,
          stdout: result.stdout,
          stderr: result.stderr,
          time: result.time,
        })
      } catch (error) {
        logger.error('Error running test case', { error })
        testResults.push({
          pass: false,
          stderr: 'Test execution failed',
        })
      }
    }

    const score = totalTests > 0 ? (passedTests / totalTests) * question.maxScore : 0

    const lastResult = testResults[testResults.length - 1] || testResults.find(r => !r.pass) || testResults[0]
    const judge0Result = {
      status: {
        id: passedTests === 0 ? 4 : passedTests === totalTests ? 3 : 4,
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

    let aiFeedback = null
    try {
      let expectedSolution: string | undefined
      try {
        const keyByLang = JSON.parse(question.answerKey || '{}')
        expectedSolution = keyByLang[language]
      } catch {}

      const baseQuestion = typeof (question as any)?.toObject === 'function' ? (question as any).toObject() : question
      const augmentedQuestion = {
        ...baseQuestion,
        type: baseQuestion?.type || 'code',
        maxScore: typeof baseQuestion?.maxScore === 'number' ? baseQuestion.maxScore : (Number(baseQuestion?.maxScore) || 0),
        rubric: baseQuestion?.rubric || {},
        prompt: `${baseQuestion?.prompt || ''}\n\nPlease review the candidate's code and provide actionable improvements and key takeaways.${expectedSolution ? `\n\nReference solution for comparison (do not copy, use for critique):\n\n\`\`\`\n${expectedSolution}\n\`\`\`` : ''}`,
      }
      const aiResult = await gradeResponse(augmentedQuestion as any, codeToGrade)
      aiFeedback = aiResult
    } catch (error) {
      logger.error('Error generating AI feedback for code', { error })
    }

    return {
      score: Math.round(score),
      judge0Result,
      aiFeedback,
    }
  } catch (error) {
    logger.error('Error grading code', { error })
    return {
      score: 0,
      judge0Result: {
        status: { id: 6, description: 'Runtime Error' },
        stderr: 'Failed to execute code',
      },
    }
  }
}


