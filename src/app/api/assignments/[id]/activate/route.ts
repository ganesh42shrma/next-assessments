import { NextRequest, NextResponse } from 'next/server'
import { getServerAuthToken } from '@/lib/authToken'
import connectDB from '@/lib/db'
import Assignment from '@/models/Assignment'
import User from '@/models/User'
import { sendInviteEmail } from '@/lib/sesMailer'
import { AppError, handleError } from '@/utils/errorHandler'
import { ROLES } from '@/utils/constants'
import crypto from 'crypto'
import { withApiLogger, apiLogger } from '@/lib/apiLogger'

async function handlePOST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const token = await getServerAuthToken(request)
    const { id } = await context.params
    
    if (!token) {
      throw new AppError('Authentication required', 401)
    }

    // Only admin can activate assignments
    if (token.role !== ROLES.ADMIN) {
      throw new AppError('Insufficient permissions', 403)
    }

    await connectDB()

    const assignment = await Assignment.findById(id)
      .populate('assignedTo', 'name email')
      .populate('questions', 'prompt type maxScore')

    if (!assignment) {
      throw new AppError('Assignment not found', 404)
    }

    if (assignment.status !== 'draft') {
      throw new AppError('Assignment is not in draft status', 400)
    }

    // Update assignment status
    assignment.status = 'active'
    assignment.emailsSent = []
    await assignment.save()

    apiLogger.info('Assignment activated', {
      assignmentId: id,
      title: assignment.title,
      assignedUserCount: assignment.assignedTo.length,
    })

    // Send invitation emails to all assigned users
    const emailPromises = assignment.assignedTo.map(async (user: any) => {
      try {
        // Generate reset token for first-time login
        const resetToken = crypto.randomBytes(32).toString('hex')
        // Align invite expiry with assignment expiry (fallback: 7 days)
        const resetExpires = assignment.expiresAt || new Date(Date.now() + 7 * 24 * 3600000)

        // Update user with reset token
        await User.findByIdAndUpdate(user._id, {
          resetToken,
          resetExpires,
        })

        // Generate preview link (pre-login assessment preview)
        const exp = (resetExpires as Date).getTime()
        const loginLink = `${process.env.NEXTAUTH_URL}/assessment-preview?assignmentId=${encodeURIComponent((await context.params).id)}&token=${resetToken}&exp=${exp}`

        // Send invitation email
        await sendInviteEmail(
          user.email,
          user.name,
          assignment.title,
          loginLink,
          resetToken,
          {
            duration: assignment.duration,
            description: assignment.description,
            expiresAt: assignment.expiresAt,
          }
        )

        // Track email sent
        assignment.emailsSent.push(user._id)
        
        apiLogger.debug('Activation email sent', {
          userEmail: user.email,
          assignmentId: id,
        })
      } catch (error) {
        apiLogger.error('Failed to send activation email', {
          userEmail: user.email,
          assignmentId: id,
          error,
        })
      }
    })

    // Wait for all emails to be sent
    await Promise.allSettled(emailPromises)

    // Update assignment with email status
    await assignment.save()

    apiLogger.info('Assignment activation completed', {
      assignmentId: id,
      emailsSentCount: assignment.emailsSent.length,
      totalUsersCount: assignment.assignedTo.length,
    })

    return NextResponse.json({
      message: 'Assignment activated and invitation emails sent',
      assignment,
    })
  } catch (error) {
    const { message, statusCode } = handleError(error)
    return NextResponse.json(
      { error: message },
      { status: statusCode }
    )
  }
}

export const POST = withApiLogger(handlePOST)
