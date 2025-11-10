import { NextRequest, NextResponse } from 'next/server'
import { getServerAuthToken } from '@/lib/authToken'
import connectDB from '@/lib/db'
import Submission from '@/models/Submission'
import Question from '@/models/Question'
import { AppError, handleError } from '@/utils/errorHandler'
import { ROLES } from '@/utils/constants'
import { getTenantFromRequest, verifyUserOrganization } from '@/lib/tenant'
import { withApiLogger } from '@/lib/apiLogger'
import logger from '@/lib/logger'

async function handleGET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const token = await getServerAuthToken(request)
    const { id } = await context.params
    
    if (!token) {
      throw new AppError('Authentication required', 401)
    }

    await connectDB()

    // Get tenant context (superadmin returns null)
    const tenant = await getTenantFromRequest(request)

    // Build query with tenant filter
    const query: any = { _id: id }
    if (token.role !== ROLES.SUPERADMIN && tenant) {
      query.organization = tenant.organizationId
    }

    const submission = await Submission.findOne(query)
      .populate('assignment', 'title duration')
      .populate('user', 'name email')
      .lean()

    if (!submission) {
      throw new AppError('Submission not found', 404)
    }

    // Check if user owns this submission or is admin/hr
    const submissionData = submission as any
    const submissionUser = submissionData.user
    
    // Verify organization access for non-superadmin
    if (token.role !== ROLES.SUPERADMIN && tenant) {
      const userBelongsToOrg = await verifyUserOrganization(
        submissionUser?._id?.toString() || '',
        tenant.organizationId
      )
      if (!userBelongsToOrg && submissionUser?._id?.toString() !== token.sub) {
        throw new AppError('Unauthorized', 403)
      }
    }
    
    // Check if user owns this submission or is admin/hr
    const isOwner = submissionUser?._id?.toString() === token.sub
    const isAdminOrHR = token.role === ROLES.ADMIN || token.role === ROLES.HR || token.role === ROLES.SUPERADMIN
    
    if (!isOwner && !isAdminOrHR) {
      throw new AppError('Unauthorized', 403)
    }

    // For regular users, check if results are published
    if (isOwner && !isAdminOrHR) {
      const submissionData = submission as any
      if (!submissionData.resultsPublished) {
        throw new AppError('Results are not yet published. Please check back later.', 403)
      }
    }

    // Get questions for this submission
    const questionIds = submissionData.responses.map((r: any) => r.questionId)
    const questions = await Question.find({ _id: { $in: questionIds } }).lean()

    // Role-based projection: users shouldn't see final scores or AI insights
    if (token.role !== ROLES.ADMIN && token.role !== ROLES.HR) {
      const masked = JSON.parse(JSON.stringify(submissionData))
      // Remove aggregate score
      delete masked.totalScore

      // For each response, hide numeric score but expose correctness
      if (Array.isArray(masked.responses)) {
        // Create a map of questions for quick lookup
        const questionMap = new Map(questions.map((q: any) => [q._id.toString(), q]))
        
        // Log raw response data for debugging
        logger.info('🔍 Reading submission responses for user view', {
          submissionId: submissionData._id?.toString(),
          totalResponses: masked.responses.length,
          rawResponses: masked.responses.map((r: any) => ({
            questionId: r.questionId?.toString(),
            score: r.score,
            scoreType: typeof r.score,
            hasAiFeedback: !!r.aiFeedback,
            aiFeedbackCorrectness: r.aiFeedback?.correctness,
          })),
        })
        
        masked.responses = masked.responses.map((r: any) => {
          const copy = { ...r }
          const question = questionMap.get(r.questionId?.toString())
          const maxScore = question?.maxScore || 0
          
          // Get score - handle various formats (number, string, undefined, null)
          let score = 0
          if (typeof copy.score === 'number' && !isNaN(copy.score)) {
            score = copy.score
          } else if (typeof copy.score === 'string') {
            score = parseFloat(copy.score) || 0
          } else if (copy.score !== null && copy.score !== undefined) {
            // Try to convert if it's some other type
            const numScore = Number(copy.score)
            score = !isNaN(numScore) ? numScore : 0
          }
          
          logger.info('📊 Calculating correctness for response', {
            questionId: r.questionId?.toString(),
            questionType: question?.type,
            originalScore: copy.score,
            parsedScore: score,
            maxScore,
            willBeCorrect: score >= maxScore,
            willBePartiallyCorrect: score > 0 && score < maxScore,
          })
          
          // Calculate correctness based on score before deleting it
          // This ensures MCQ and other auto-graded questions show correct status
          if (maxScore > 0 && score !== undefined && score !== null) {
            if (score >= maxScore) {
              copy.correctness = 'Correct'
            } else if (score > 0 && score < maxScore) {
              copy.correctness = 'Partially Correct'
            } else {
              copy.correctness = 'Incorrect'
            }
          } else {
            // Fallback: use aiFeedback if available, otherwise mark as incorrect
            copy.correctness = copy.aiFeedback?.correctness || 'Incorrect'
          }
          
          // Keep correctness from aiFeedback if available (for AI-graded questions)
          // But only override if AI feedback exists and score-based calculation might be wrong
          if (copy.aiFeedback?.correctness) {
            // For AI-graded questions (text, audio, etc.), prefer AI feedback
            // For auto-graded (MCQ, code with Judge0), prefer score-based calculation
            const isAutoGraded = question?.type === 'mcq' || (question?.type === 'code' && !copy.aiFeedback.correctness)
            if (!isAutoGraded) {
              copy.correctness = copy.aiFeedback.correctness
            }
            
            copy.aiFeedback = {
              correctness: copy.aiFeedback.correctness || copy.correctness,
              rationale: copy.aiFeedback.rationale,
              suggestions: copy.aiFeedback.suggestions,
              flaggedIssues: copy.aiFeedback.flaggedIssues,
              userImprovementTips: copy.aiFeedback.userImprovementTips,
            }
          }
          
          delete copy.score
          // Hide AI prompt/model, insights
          delete copy.aiInput
          if (copy.aiFeedback && copy.aiFeedback.insights) delete copy.aiFeedback.insights
          return copy
        })
      }
      
      // Include overallFeedback for candidates but hide HR summary
      if (masked.overallFeedback) {
        masked.overallFeedback = {
          userFeedback: masked.overallFeedback.userFeedback,
          strengths: masked.overallFeedback.strengths,
          weaknesses: masked.overallFeedback.weaknesses,
          recommendations: masked.overallFeedback.recommendations,
        }
      }

      return NextResponse.json({
        submission: masked,
        questions,
      })
    }

    // HR/Admin full view
    // Log AI feedback availability for debugging
    logger.info('🔍 Reading submission for Admin/HR view', {
      submissionId: submissionData._id?.toString(),
      totalResponses: submissionData.responses?.length || 0,
      responsesWithAiFeedback: submissionData.responses?.filter((r: any) => r.aiFeedback).length || 0,
      responsesWithInsights: submissionData.responses?.filter((r: any) => r.aiFeedback?.insights).length || 0,
      resultsPublished: submissionData.resultsPublished,
      resultsPublishedAt: submissionData.resultsPublishedAt,
      hasOverallFeedback: !!submissionData.overallFeedback,
      overallFeedbackKeys: submissionData.overallFeedback ? Object.keys(submissionData.overallFeedback) : [],
      responseDetails: submissionData.responses?.map((r: any) => ({
        questionId: r.questionId?.toString(),
        hasAiFeedback: !!r.aiFeedback,
        hasInsights: !!r.aiFeedback?.insights,
        aiFeedbackKeys: r.aiFeedback ? Object.keys(r.aiFeedback) : [],
      })),
    })
    
    // Ensure resultsPublished is included in response
    const responseData = {
      ...submissionData,
      resultsPublished: submissionData.resultsPublished ?? false,
      resultsPublishedAt: submissionData.resultsPublishedAt || null,
    }
    
    return NextResponse.json({ submission: responseData, questions })
  } catch (error) {
    const { message, statusCode } = handleError(error)
    return NextResponse.json(
      { error: message },
      { status: statusCode }
    )
  }
}

export const GET = withApiLogger(handleGET)
