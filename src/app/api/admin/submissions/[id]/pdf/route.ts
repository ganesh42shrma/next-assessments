import { NextRequest, NextResponse } from 'next/server'
import { getServerAuthToken } from '@/lib/authToken'
import connectDB from '@/lib/db'
import Submission from '@/models/Submission'
import Question from '@/models/Question'
import { generateAssessmentReport } from '@/lib/pdfGenerator'
import { AppError, handleError } from '@/utils/errorHandler'
import { ROLES } from '@/utils/constants'
import { withApiLogger, apiLogger } from '@/lib/apiLogger'

export const runtime = 'nodejs'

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

    // Only admin can generate PDFs
    if (token.role !== ROLES.ADMIN) {
      throw new AppError('Insufficient permissions', 403)
    }

    await connectDB()

    const submission = await Submission.findById(id)
      .populate('user', 'name email')
      .populate('assignment', 'title duration')

    if (!submission) {
      throw new AppError('Submission not found', 404)
    }

    // Get questions for this submission
    const questionIds = submission.responses.map((r: any) => r.questionId)
    const questions = await Question.find({ _id: { $in: questionIds } })

    const questionMap = new Map(questions.map(q => [q._id.toString(), q]))

    // Create submission with details for PDF generation
    const submissionWithDetails = {
      ...submission.toObject(),
      user: {
        _id: submission.user._id,
        name: submission.user.name,
        email: submission.user.email,
      },
      assignment: {
        _id: submission.assignment._id,
        title: submission.assignment.title,
        duration: submission.assignment.duration,
        questions: questions.map(q => ({
          _id: q._id,
          prompt: q.prompt,
          type: q.type,
          maxScore: q.maxScore,
          options: q.options,
          language: q.language,
        })),
      },
    }

    apiLogger.info('Starting PDF generation', { submissionId: id })
    
    const pdfBuffer = await Promise.race([
      generateAssessmentReport(submissionWithDetails),
      new Promise<never>((_, reject) => 
        setTimeout(() => reject(new Error('PDF generation timeout after 30 seconds')), 30000)
      )
    ])

    if (!pdfBuffer || pdfBuffer.length === 0) {
      throw new AppError('Failed to generate PDF - empty buffer', 500)
    }

    apiLogger.info('PDF generated successfully', { 
      submissionId: id, 
      bufferSize: pdfBuffer.length 
    })

    return new NextResponse(new Uint8Array(pdfBuffer), {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="assessment-report-${submission._id}.pdf"`,
      },
    })
  } catch (error: any) {
    const { message, statusCode } = handleError(error)
    return NextResponse.json(
      { error: message, details: error?.message },
      { status: statusCode }
    )
  }
}

export const GET = withApiLogger(handleGET)

