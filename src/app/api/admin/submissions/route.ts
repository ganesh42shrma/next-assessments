import { NextRequest, NextResponse } from 'next/server'
import { getServerAuthToken } from '@/lib/authToken'
import { models, Types } from 'mongoose'
import connectDB from '@/lib/db'
import Submission from '@/models/Submission'
import Assignment from '@/models/Assignment'
import Question from '@/models/Question'
import User from '@/models/User'
import { AppError, handleError } from '@/utils/errorHandler'
import { ROLES } from '@/utils/constants'
import { getTenantFromRequest, addTenantFilter } from '@/lib/tenant'
import { withApiLogger } from '@/lib/apiLogger'

async function handleGET(request: NextRequest) {
  try {
    const token = await getServerAuthToken(request)
    
    if (!token) {
      throw new AppError('Authentication required', 401)
    }

    // Only admin or superadmin can view submissions
    if (token.role !== ROLES.ADMIN && token.role !== ROLES.SUPERADMIN) {
      throw new AppError('Insufficient permissions', 403)
    }

    await connectDB()

    // Get tenant context (superadmin returns null)
    const tenant = await getTenantFromRequest(request)

    // Ensure models are registered
    const AssignmentModel = models.Assignment || Assignment
    const UserModel = models.User || User
    // Ensure Question model is registered for population below
    const QuestionModel = models.Question || Question

    const { searchParams } = new URL(request.url)
    const assignmentId = searchParams.get('assignmentId')
    const userId = searchParams.get('userId')
    const status = searchParams.get('status')
    const minScore = searchParams.get('minScore')
    const maxScore = searchParams.get('maxScore')
    const startDate = searchParams.get('startDate')
    const endDate = searchParams.get('endDate')
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '10')

    const query: any = {}
    
    // Apply tenant filter (superadmin can see all)
    if (token.role !== ROLES.SUPERADMIN) {
      if (!tenant) {
        throw new AppError('Invalid organization', 403)
      }
      addTenantFilter(query, tenant.organizationId)
    }

    if (assignmentId) {
      if (!Types.ObjectId.isValid(assignmentId)) {
        throw new AppError('Invalid assignment ID', 400)
      }
      query.assignment = new Types.ObjectId(assignmentId)
    }

    if (userId) {
      if (!Types.ObjectId.isValid(userId)) {
        throw new AppError('Invalid user ID', 400)
      }
      query.user = new Types.ObjectId(userId)
    }

    if (minScore || maxScore) {
      query.totalScore = {}
      if (minScore) query.totalScore.$gte = parseInt(minScore)
      if (maxScore) query.totalScore.$lte = parseInt(maxScore)
    }

    // Handle date filtering - combine with status if needed
    if (status === 'submitted') {
      query.submittedAt = { $exists: true }
      if (startDate) query.submittedAt.$gte = new Date(startDate)
      if (endDate) query.submittedAt.$lte = new Date(endDate)
    } else if (status === 'draft') {
      query.submittedAt = { $exists: false }
      // Drafts don't have submittedAt, so date filters don't apply
    } else {
      // No status filter, but date filters might apply
      if (startDate || endDate) {
        query.submittedAt = {}
        if (startDate) query.submittedAt.$gte = new Date(startDate)
        if (endDate) query.submittedAt.$lte = new Date(endDate)
      }
    }

    const submissions = await Submission.find(query)
      .populate('user', 'name email')
      .populate('assignment', 'title duration')
      .populate('retakeAllowedBy', 'name email')
      // Include question metadata for each response so clients can render types/prompts safely
      .populate('responses.questionId', 'type prompt maxScore')
      .sort({ attemptNumber: -1, submittedAt: -1, createdAt: -1 }) // Show latest attempts first
      .skip((page - 1) * limit)
      .limit(limit)
      .lean()

    const total = await Submission.countDocuments(query)

    // Calculate statistics
    const stats = await Submission.aggregate([
      { $match: query },
      {
        $group: {
          _id: null,
          totalSubmissions: { $sum: 1 },
          averageScore: { $avg: '$totalScore' },
          maxScore: { $max: '$totalScore' },
          minScore: { $min: '$totalScore' },
          submittedCount: {
            $sum: { $cond: [{ $ne: ['$submittedAt', null] }, 1, 0] }
          }
        }
      }
    ])

    return NextResponse.json({
      submissions,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
      stats: stats[0] || {
        totalSubmissions: 0,
        averageScore: 0,
        maxScore: 0,
        minScore: 0,
        submittedCount: 0,
      },
    })
  } catch (error) {
    const { message, statusCode} = handleError(error)
    return NextResponse.json(
      { error: message },
      { status: statusCode }
    )
  }
}

export const GET = withApiLogger(handleGET)

