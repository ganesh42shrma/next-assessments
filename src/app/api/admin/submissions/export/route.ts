import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/app/api/auth/[...nextauth]/route'
import connectDB from '@/lib/db'
import Submission from '@/models/Submission'
import Question from '@/models/Question'
import { generateExcelReport } from '@/lib/excelGenerator'
import { generateSummaryReport } from '@/lib/pdfGenerator'
import { SubmissionWithDetails } from '@/types/grading'
import { withApiLogger, apiLogger } from '@/lib/apiLogger'

async function handlePOST(req: NextRequest) {
  try {
    const session = await auth()
    if (!session || session.user.role !== 'admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    await connectDB()

    const body = await req.json()
    const { submissionIds, format, assignmentId } = body

    if (!format || !['pdf', 'excel'].includes(format)) {
      return NextResponse.json({ error: 'Invalid format. Must be "pdf" or "excel"' }, { status: 400 })
    }

    // Build query
    const query: any = {}
    if (assignmentId) {
      query.assignment = assignmentId
    }
    if (submissionIds && Array.isArray(submissionIds) && submissionIds.length > 0) {
      query._id = { $in: submissionIds }
    }

    // Fetch submissions with details
    const submissions = await Submission.find(query)
      .populate('user', 'name email')
      .populate('assignment', 'title duration')
      .lean()

    if (submissions.length === 0) {
      return NextResponse.json({ error: 'No submissions found' }, { status: 404 })
    }

    // Get questions for all submissions
    const allQuestionIds = new Set<string>()
    submissions.forEach((sub: any) => {
      sub.responses?.forEach((r: any) => {
        if (r.questionId) allQuestionIds.add(r.questionId.toString())
      })
    })

    const questions = await Question.find({ _id: { $in: Array.from(allQuestionIds) } }).lean()
    const questionMap = new Map((questions as any[]).map((q: any) => [q._id.toString(), q]))

    // Enrich submissions with question details
    const submissionsWithDetails: SubmissionWithDetails[] = submissions.map((sub: any) => ({
      ...sub,
      responses: sub.responses.map((r: any) => ({
        ...r,
        question: questionMap.get(r.questionId?.toString() || ''),
      })),
      questions: sub.responses.map((r: any) => questionMap.get(r.questionId?.toString() || {})),
    })) as SubmissionWithDetails[]

    // Generate export
    if (format === 'excel') {
      const buffer = generateExcelReport(submissionsWithDetails)
      apiLogger.info('Excel export generated', {
        submissionCount: submissions.length,
        format: 'excel',
        adminId: (session as any).user.id,
      })
      return new NextResponse(new Uint8Array(buffer), {
        headers: {
          'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
          'Content-Disposition': `attachment; filename="assessment-results-${Date.now()}.xlsx"`,
        },
      })
    } else {
      // PDF - generate summary report for multiple submissions
      const buffer = await generateSummaryReport(submissionsWithDetails)
      apiLogger.info('PDF export generated', {
        submissionCount: submissions.length,
        format: 'pdf',
        adminId: (session as any).user.id,
      })
      return new NextResponse(new Uint8Array(buffer), {
        headers: {
          'Content-Type': 'application/pdf',
          'Content-Disposition': `attachment; filename="assessment-results-${Date.now()}.pdf"`,
        },
      })
    }
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to export submissions' }, { status: 500 })
  }
}

export const POST = withApiLogger(handlePOST)

