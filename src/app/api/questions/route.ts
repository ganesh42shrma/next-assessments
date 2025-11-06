import { NextRequest, NextResponse } from 'next/server'
import { getToken } from 'next-auth/jwt'
import connectDB from '@/lib/db'
import Question from '@/models/Question'
import { questionSchema } from '@/utils/validators'
import { AppError, handleError } from '@/utils/errorHandler'
import { ROLES } from '@/utils/constants'
import { getTenantFromRequest, addTenantFilter } from '@/lib/tenant'

export async function GET(request: NextRequest) {
  try {
    const token = await getToken({ req: request, secret: process.env.NEXTAUTH_SECRET })
    
    if (!token) {
      throw new AppError('Authentication required', 401)
    }

    // Only admin and HR can view questions
    if (token.role !== ROLES.ADMIN && token.role !== ROLES.HR) {
      throw new AppError('Insufficient permissions', 403)
    }

    await connectDB()

    // Get tenant context
    const tenant = await getTenantFromRequest(request)
    if (!tenant) {
      throw new AppError('Invalid organization', 403)
    }

    const { searchParams } = new URL(request.url)
    const type = searchParams.get('type')
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '10')

    const query: any = {}
    if (type) {
      query.type = type
    }
    
    // Filter by organization
    addTenantFilter(query, tenant.organizationId)

    const questions = await Question.find(query)
      .populate('createdBy', 'name email')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)

    const total = await Question.countDocuments(query)

    return NextResponse.json({
      questions,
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

    // Only admin can create questions
    if (token.role !== ROLES.ADMIN) {
      throw new AppError('Insufficient permissions', 403)
    }

    const body = await request.json()
    const validatedData = questionSchema.parse(body)

    await connectDB()

    // Get tenant context
    const tenant = await getTenantFromRequest(request)
    if (!tenant) {
      throw new AppError('Invalid organization', 403)
    }

    const question = new Question({
      ...validatedData,
      createdBy: token.sub,
      organization: tenant.organizationId,
      rubricVersion: 1,
    })

    await question.save()
    await question.populate('createdBy', 'name email')

    return NextResponse.json(
      { 
        message: 'Question created successfully',
        question 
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
