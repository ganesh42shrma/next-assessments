import { NextRequest, NextResponse } from 'next/server'
import { getServerAuthToken } from '@/lib/authToken'
import connectDB from '@/lib/db'
import Submission from '@/models/Submission'
import Question from '@/models/Question'
import { AppError, handleError } from '@/utils/errorHandler'
import { ROLES } from '@/utils/constants'
import { getTenantFromRequest, verifyUserOrganization } from '@/lib/tenant'
import { withApiLogger } from '@/lib/apiLogger'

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
    
    if (
      submissionUser?._id?.toString() !== token.sub &&
      token.role !== ROLES.ADMIN &&
      token.role !== ROLES.HR &&
      token.role !== ROLES.SUPERADMIN
    ) {
      throw new AppError('Unauthorized', 403)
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
        masked.responses = masked.responses.map((r: any) => {
          const copy = { ...r }
          // Keep correctness as boolean/label, hide score number
          if (copy.aiFeedback) {
            copy.aiFeedback = {
              correctness: copy.aiFeedback.correctness,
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
    return NextResponse.json({ submission: submissionData, questions })
  } catch (error) {
    const { message, statusCode } = handleError(error)
    return NextResponse.json(
      { error: message },
      { status: statusCode }
    )
  }
}

export const GET = withApiLogger(handleGET)
