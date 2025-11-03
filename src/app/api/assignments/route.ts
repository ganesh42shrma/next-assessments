import { NextRequest, NextResponse } from 'next/server'
import { getToken } from 'next-auth/jwt'
import connectDB from '@/lib/db'
import Assignment from '@/models/Assignment'
import Question from '@/models/Question'
import User from '@/models/User'
import { assignmentSchema } from '@/utils/validators'
import { AppError, handleError } from '@/utils/errorHandler'
import { ROLES } from '@/utils/constants'

export async function GET(request: NextRequest) {
  try {
    const token = await getToken({ req: request, secret: process.env.NEXTAUTH_SECRET })
    
    if (!token) {
      throw new AppError('Authentication required', 401)
    }

    await connectDB()

    const { searchParams } = new URL(request.url)
    const status = searchParams.get('status')
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '10')

    const query: any = {}
    if (status) {
      query.status = status
    }

    // Role-based scoping
    if (token.role === ROLES.ADMIN || token.role === ROLES.HR) {
      // no extra filter
    } else {
      // regular user: only assignments assigned to them
      query.assignedTo = token.sub
      // optionally only active assignments; comment out to show drafts
      // query.status = 'active'
    }

    const assignments = await Assignment.find(query)
      .populate('questions', 'prompt type maxScore')
      .populate('assignedTo', 'name email')
      .populate('createdBy', 'name email')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)

    const total = await Assignment.countDocuments(query)

    // For regular users, include submission status
    let assignmentsWithStatus = assignments
    if (token.role === ROLES.USER) {
      const Submission = (await import('@/models/Submission')).default
      const assignmentIds = assignments.map(a => a._id)
      
      const submissions = await Submission.find({
        user: token.sub,
        assignment: { $in: assignmentIds },
      }).select('_id assignment submittedAt')

      const submissionMap = new Map(
        submissions.map(s => [s.assignment.toString(), { _id: s._id, submittedAt: s.submittedAt }])
      )

      assignmentsWithStatus = assignments.map(assignment => {
        const submission = submissionMap.get(assignment._id.toString())
        return {
          ...assignment.toObject(),
          userSubmission: submission || null,
        }
      })
    }

    return NextResponse.json({
      assignments: assignmentsWithStatus,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    })
  } catch (error) {
    const { message, statusCode } = handleError(error)
    return NextResponse.json(
      { error: message },
      { status: statusCode }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const token = await getToken({ req: request, secret: process.env.NEXTAUTH_SECRET })
    
    if (!token) {
      throw new AppError('Authentication required', 401)
    }

    // Only admin can create assignments
    if (token.role !== ROLES.ADMIN) {
      throw new AppError('Insufficient permissions', 403)
    }

    const body = await request.json()
    const validatedData = assignmentSchema.parse(body)

    await connectDB()

    // Verify questions exist
    const questions = await Question.find({ _id: { $in: validatedData.questions } })
    if (questions.length !== validatedData.questions.length) {
      throw new AppError('One or more questions not found', 400)
    }

    // Verify users exist
    const users = await User.find({ _id: { $in: validatedData.assignedTo } })
    if (users.length !== validatedData.assignedTo.length) {
      throw new AppError('One or more users not found', 400)
    }

    const assignment = new Assignment({
      ...validatedData,
      createdBy: token.sub,
    })

    await assignment.save()
    await assignment.populate([
      { path: 'questions', select: 'prompt type maxScore' },
      { path: 'assignedTo', select: 'name email' },
      { path: 'createdBy', select: 'name email' },
    ])

    return NextResponse.json(
      { 
        message: 'Assignment created successfully',
        assignment 
      },
      { status: 201 }
    )
  } catch (error) {
    const { message, statusCode } = handleError(error)
    return NextResponse.json(
      { error: message },
      { status: statusCode }
    )
  }
}
