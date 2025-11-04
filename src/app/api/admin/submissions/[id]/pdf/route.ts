import { NextRequest, NextResponse } from 'next/server'
import { getToken } from 'next-auth/jwt'
import connectDB from '@/lib/db'
import Submission from '@/models/Submission'
import Question from '@/models/Question'
import { generateAssessmentReport } from '@/lib/pdfGenerator'
import { AppError, handleError } from '@/utils/errorHandler'
import { ROLES } from '@/utils/constants'

export const runtime = 'nodejs'

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const token = await getToken({ req: request, secret: process.env.NEXTAUTH_SECRET })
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
      },
    }

    console.log('Starting PDF generation for submission:', id)
    console.log('Submission data:', JSON.stringify(submissionWithDetails, null, 2).substring(0, 500))
    
    const pdfBuffer = await Promise.race([
      generateAssessmentReport(submissionWithDetails),
      new Promise<never>((_, reject) => 
        setTimeout(() => reject(new Error('PDF generation timeout after 30 seconds')), 30000)
      )
    ])

    if (!pdfBuffer || pdfBuffer.length === 0) {
      console.error('PDF buffer is empty')
      throw new AppError('Failed to generate PDF - empty buffer', 500)
    }

    console.log('PDF generated successfully, buffer size:', pdfBuffer.length)

    return new NextResponse(new Uint8Array(pdfBuffer), {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="assessment-report-${submission._id}.pdf"`,
      },
    })
  } catch (error: any) {
    console.error('PDF generation error:', error)
    console.error('Error stack:', error?.stack)
    console.error('Error message:', error?.message)
    const { message, statusCode } = handleError(error)
    return NextResponse.json(
      { error: message, details: error?.message },
      { status: statusCode }
    )
  }
}

