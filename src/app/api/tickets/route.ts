import { NextRequest, NextResponse } from 'next/server'
import { getServerAuthToken } from '@/lib/authToken'
import connectDB from '@/lib/db'
import Ticket from '@/models/Ticket'
import User from '@/models/User'
import { AppError, handleError } from '@/utils/errorHandler'
import { getTenantFromRequest } from '@/lib/tenant'
import { withApiLogger, apiLogger } from '@/lib/apiLogger'
import { z } from 'zod'
import { SESClient, SendEmailCommand } from '@aws-sdk/client-ses'

const sesClient = new SESClient({
  region: process.env.AWS_REGION!,
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID!,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!,
  },
})

const ticketSchema = z.object({
  title: z.string().min(1, 'Title is required').max(200, 'Title must be less than 200 characters'),
  type: z.enum(['bug', 'feature_request', 'technical_issue', 'account_issue', 'billing', 'other']),
  description: z.string().min(10, 'Description must be at least 10 characters').max(5000, 'Description must be less than 5000 characters'),
  priority: z.enum(['low', 'medium', 'high', 'urgent']).optional(),
})

async function handlePOST(request: NextRequest) {
  try {
    const token = await getServerAuthToken(request)
    
    if (!token) {
      throw new AppError('Authentication required', 401)
    }

    // Only admin and HR can create tickets
    if (token.role !== 'admin' && token.role !== 'hr') {
      throw new AppError('Only admins and HR can create tickets', 403)
    }

    const body = await request.json()
    const validatedData = ticketSchema.parse(body)

    await connectDB()

    // Get tenant context
    const tenant = await getTenantFromRequest(request)
    if (!tenant) {
      throw new AppError('Invalid organization', 403)
    }

    const ticket = new Ticket({
      title: validatedData.title,
      type: validatedData.type,
      description: validatedData.description,
      priority: validatedData.priority || 'medium',
      createdBy: token.sub,
      organization: tenant.organizationId,
      status: 'open',
    })

    await ticket.save()
    await ticket.populate('createdBy', 'name email')

    // Get creator info for email
    const creator = await User.findById(token.sub).select('name email')
    const creatorName = creator?.name || 'Admin/HR User'
    const creatorEmail = creator?.email || ''

    // Get all superadmin emails
    const superAdmins = await User.find({ role: 'superadmin' }).select('email').lean()
    const superAdminEmails = superAdmins.map((sa: any) => sa.email).filter(Boolean)

    // Prepare email recipients
    const recipients = ['support@machinehack.com', ...superAdminEmails].filter(Boolean)

    // Send notification emails
    if (recipients.length > 0) {
      const ticketTypeLabels: Record<string, string> = {
        bug: 'Bug Report',
        feature_request: 'Feature Request',
        technical_issue: 'Technical Issue',
        account_issue: 'Account Issue',
        billing: 'Billing Inquiry',
        other: 'Other',
      }

      const priorityLabels: Record<string, string> = {
        low: 'Low',
        medium: 'Medium',
        high: 'High',
        urgent: 'Urgent',
      }

      const htmlContent = `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <title>New Support Ticket</title>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: #059669; color: white; padding: 20px; text-align: center; }
            .content { padding: 20px; background: #f9fafb; }
            .ticket-info { background: white; padding: 15px; margin: 15px 0; border-left: 4px solid #059669; }
            .label { font-weight: bold; color: #666; }
            .value { margin-bottom: 10px; }
            .description { background: white; padding: 15px; margin: 15px 0; border-radius: 4px; }
            .footer { padding: 20px; text-align: center; color: #666; font-size: 14px; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>New Support Ticket</h1>
            </div>
            <div class="content">
              <p>A new support ticket has been submitted:</p>
              <div class="ticket-info">
                <div class="value"><span class="label">Title:</span> ${validatedData.title}</div>
                <div class="value"><span class="label">Type:</span> ${ticketTypeLabels[validatedData.type] || validatedData.type}</div>
                <div class="value"><span class="label">Priority:</span> ${priorityLabels[validatedData.priority || 'medium']}</div>
                <div class="value"><span class="label">Submitted by:</span> ${creatorName} (${creatorEmail})</div>
                <div class="value"><span class="label">Organization ID:</span> ${tenant.organizationId}</div>
                <div class="value"><span class="label">Ticket ID:</span> ${ticket._id}</div>
              </div>
              <div class="description">
                <div class="label">Description:</div>
                <div style="white-space: pre-wrap; margin-top: 10px;">${validatedData.description}</div>
              </div>
              <p style="margin-top: 20px;">Please review and respond to this ticket as soon as possible.</p>
            </div>
            <div class="footer">
              <p>This is an automated message from MachineHack Enterprise.</p>
            </div>
          </div>
        </body>
        </html>
      `

      const command = new SendEmailCommand({
        Source: process.env.AWS_SES_FROM_EMAIL!,
        Destination: {
          ToAddresses: recipients,
        },
        Message: {
          Subject: {
            Data: `[Ticket #${ticket._id}] ${validatedData.title} - ${ticketTypeLabels[validatedData.type] || validatedData.type}`,
            Charset: 'UTF-8',
          },
          Body: {
            Html: {
              Data: htmlContent,
              Charset: 'UTF-8',
            },
          },
        },
      })

      try {
        await sesClient.send(command)
        apiLogger.info('Ticket notification emails sent', {
          ticketId: ticket._id,
          recipients: recipients.length,
        })
      } catch (emailError) {
        // Log email error but don't fail ticket creation
        apiLogger.error('Failed to send ticket notification emails', emailError, {
          ticketId: ticket._id,
        })
      }
    }

    apiLogger.info('Ticket created successfully', {
      ticketId: ticket._id,
      type: ticket.type,
      priority: ticket.priority,
      organizationId: tenant.organizationId,
      createdBy: token.sub,
    })

    return NextResponse.json(
      { 
        message: 'Ticket created successfully',
        ticket 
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

async function handleGET(request: NextRequest) {
  try {
    const token = await getServerAuthToken(request)
    
    if (!token) {
      throw new AppError('Authentication required', 401)
    }

    // Admin, HR, and superadmin can view tickets
    if (token.role !== 'admin' && token.role !== 'hr' && token.role !== 'superadmin') {
      throw new AppError('Insufficient permissions to view tickets', 403)
    }

    await connectDB()

    const { searchParams } = new URL(request.url)
    const status = searchParams.get('status')
    const type = searchParams.get('type')
    const organizationId = searchParams.get('organizationId') // For superadmin filtering

    const query: any = {}

    // Apply tenant filter for admin/HR, but not for superadmin
    if (token.role === 'superadmin') {
      // Superadmin can see all tickets, optionally filtered by organization
      if (organizationId) {
        query.organization = organizationId
      }
    } else {
      // Admin/HR can only see tickets from their organization
      const tenant = await getTenantFromRequest(request)
      if (!tenant) {
        throw new AppError('Invalid organization', 403)
      }
      query.organization = tenant.organizationId
    }

    if (status) {
      query.status = status
    }

    if (type) {
      query.type = type
    }

    const tickets = await Ticket.find(query)
      .populate('createdBy', 'name email')
      .populate('assignedTo', 'name email')
      .populate('resolvedBy', 'name email')
      .sort({ createdAt: -1 })
      .limit(100)

    return NextResponse.json({ tickets })
  } catch (error) {
    const { message, statusCode } = handleError(error)
    return NextResponse.json(
      { error: message },
      { status: statusCode }
    )
  }
}

export const POST = withApiLogger(handlePOST)
export const GET = withApiLogger(handleGET)

