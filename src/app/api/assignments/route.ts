import { NextRequest, NextResponse } from 'next/server'
import { getServerAuthToken } from '@/lib/authToken'
import connectDB from '@/lib/db'
import Assignment from '@/models/Assignment'
import Question from '@/models/Question'
import User from '@/models/User'
import { assignmentSchema } from '@/utils/validators'
import { AppError, handleError } from '@/utils/errorHandler'
import { ROLES } from '@/utils/constants'
import { getTenantFromRequest, addTenantFilter, verifyUserOrganization } from '@/lib/tenant'
import { withApiLogger, apiLogger } from '@/lib/apiLogger'

async function handleGET(request: NextRequest) {
  try {
    const token = await getServerAuthToken(request)
    
    if (!token) {
      throw new AppError('Authentication required', 401)
    }

    await connectDB()

    // Get tenant context (superadmin returns null)
    const tenant = await getTenantFromRequest(request)
    
    const { searchParams } = new URL(request.url)
    const status = searchParams.get('status')
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '10')

    const query: any = {}
    if (status) {
      query.status = status
    }

    // Role-based scoping with tenant filtering
    if (token.role === ROLES.SUPERADMIN) {
      // Superadmin can see all assignments (no tenant filter)
    } else if (token.role === ROLES.ADMIN || token.role === ROLES.HR) {
      // Admin/HR: filter by organization
      if (!tenant) {
        throw new AppError('Invalid organization', 403)
      }
      addTenantFilter(query, tenant.organizationId)
    } else {
      // Regular user: only assignments assigned to them in their organization
      if (!tenant) {
        throw new AppError('Invalid organization', 403)
      }
      addTenantFilter(query, tenant.organizationId)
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
      })
        .select('_id assignment submittedAt resultsPublished attemptNumber createdAt')
        .sort({ attemptNumber: -1, createdAt: -1 })

      const submissionMap = new Map(
        submissions.map(s => [s.assignment.toString(), { 
          _id: s._id, 
          submittedAt: s.submittedAt,
          resultsPublished: s.resultsPublished || false 
        }])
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

async function handlePOST(request: NextRequest) {
  try {
    const token = await getServerAuthToken(request)
    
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

    // Get tenant context
    const tenant = await getTenantFromRequest(request)
    if (!tenant) {
      throw new AppError('Invalid organization', 403)
    }

    // Verify questions exist and belong to the organization
    const questions = await Question.find({ 
      _id: { $in: validatedData.questions },
      organization: tenant.organizationId,
    })
    if (questions.length !== validatedData.questions.length) {
      throw new AppError('One or more questions not found or do not belong to your organization', 400)
    }

    // Verify users exist and belong to the organization
    const users = await User.find({ 
      _id: { $in: validatedData.assignedTo },
      organization: tenant.organizationId,
    })
    if (users.length !== validatedData.assignedTo.length) {
      throw new AppError('One or more users not found or do not belong to your organization', 400)
    }

    const assignment = new Assignment({
      ...validatedData,
      createdBy: token.sub,
      organization: tenant.organizationId,
    })

    await assignment.save()
    await assignment.populate([
      { path: 'questions', select: 'prompt type maxScore' },
      { path: 'assignedTo', select: 'name email' },
      { path: 'createdBy', select: 'name email' },
    ])

    // Log assignment creation
    apiLogger.info('Assignment created successfully', {
      assignmentId: assignment._id,
      title: assignment.title,
      questionCount: assignment.questions.length,
      assignedToCount: assignment.assignedTo.length,
      organizationId: tenant.organizationId,
      createdBy: token.sub,
    })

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

export const GET = withApiLogger(handleGET)
export const POST = withApiLogger(handlePOST)
