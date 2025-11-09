import { NextRequest, NextResponse } from 'next/server'
import { getServerAuthToken } from '@/lib/authToken'
import connectDB from '@/lib/db'
import Ticket from '@/models/Ticket'
import { AppError, handleError } from '@/utils/errorHandler'
import { getTenantFromRequest } from '@/lib/tenant'
import { withApiLogger, apiLogger } from '@/lib/apiLogger'
import { z } from 'zod'

const updateTicketSchema = z.object({
  status: z.enum(['open', 'in_progress', 'resolved', 'closed']).optional(),
  resolution: z.string().max(5000).optional(),
})

async function handlePATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const token = await getServerAuthToken(request)
    const { id } = await context.params
    
    if (!token) {
      throw new AppError('Authentication required', 401)
    }

    // Only superadmin can update tickets
    if (token.role !== 'superadmin') {
      throw new AppError('Only superadmins can update tickets', 403)
    }

    const body = await request.json()
    const validatedData = updateTicketSchema.parse(body)

    await connectDB()

    // Find ticket (superadmin can access any ticket)
    const ticket = await Ticket.findById(id)

    if (!ticket) {
      throw new AppError('Ticket not found', 404)
    }

    // Update ticket
    if (validatedData.status) {
      ticket.status = validatedData.status
      if (validatedData.status === 'resolved' || validatedData.status === 'closed') {
        ticket.resolvedAt = new Date()
        ticket.resolvedBy = token.sub as any
      }
    }

    if (validatedData.resolution) {
      ticket.resolution = validatedData.resolution
    }

    await ticket.save()
    await ticket.populate('createdBy', 'name email')
    await ticket.populate('resolvedBy', 'name email')

    apiLogger.info('Ticket updated', {
      ticketId: ticket._id,
      status: ticket.status,
      updatedBy: token.sub,
    })

    return NextResponse.json({
      message: 'Ticket updated successfully',
      ticket,
    })
  } catch (error) {
    const { message, statusCode } = handleError(error)
    return NextResponse.json(
      { error: message },
      { status: statusCode }
    )
  }
}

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

    // Admin, HR, and superadmin can view tickets
    if (token.role !== 'admin' && token.role !== 'hr' && token.role !== 'superadmin') {
      throw new AppError('Insufficient permissions to view tickets', 403)
    }

    await connectDB()

    // Find ticket
    let ticket
    if (token.role === 'superadmin') {
      // Superadmin can view any ticket
      ticket = await Ticket.findById(id)
        .populate('createdBy', 'name email')
        .populate('assignedTo', 'name email')
        .populate('resolvedBy', 'name email')
    } else {
      // Admin/HR can only view tickets from their organization
      const tenant = await getTenantFromRequest(request)
      if (!tenant) {
        throw new AppError('Invalid organization', 403)
      }
      ticket = await Ticket.findOne({
        _id: id,
        organization: tenant.organizationId,
      })
        .populate('createdBy', 'name email')
        .populate('assignedTo', 'name email')
        .populate('resolvedBy', 'name email')
    }

    if (!ticket) {
      throw new AppError('Ticket not found', 404)
    }

    return NextResponse.json({ ticket })
  } catch (error) {
    const { message, statusCode } = handleError(error)
    return NextResponse.json(
      { error: message },
      { status: statusCode }
    )
  }
}

export const PATCH = withApiLogger(handlePATCH)
export const GET = withApiLogger(handleGET)

