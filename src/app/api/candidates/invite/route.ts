import { NextRequest, NextResponse } from 'next/server'
import { getServerAuthToken } from '@/lib/authToken'
import connectDB from '@/lib/db'
import User from '@/models/User'
import { AppError, handleError } from '@/utils/errorHandler'
import { ROLES } from '@/utils/constants'
import crypto from 'crypto'
import { sendCandidateInviteEmail } from '@/lib/sesMailer'
import { z } from 'zod'
import Notification from '@/models/Notification'
import { getTenantFromRequest } from '@/lib/tenant'
import { withApiLogger, apiLogger } from '@/lib/apiLogger'

const inviteCandidateSchema = z.object({
  email: z.string().email('Invalid email address'),
  name: z.string().min(1, 'Name is required'),
})

async function handlePOST(request: NextRequest) {
  try {
    const token = await getServerAuthToken(request)
    
    if (!token) {
      throw new AppError('Authentication required', 401)
    }

    // Only admin and HR can invite candidates
    if (token.role !== ROLES.ADMIN && token.role !== ROLES.HR) {
      throw new AppError('Insufficient permissions', 403)
    }

    const body = await request.json()
    const { email, name } = inviteCandidateSchema.parse(body)

    await connectDB()

    // Get tenant context
    const tenant = await getTenantFromRequest(request)
    if (!tenant) {
      throw new AppError('Invalid organization', 403)
    }

    // Check if user already exists in this organization
    const existingUser = await User.findOne({ 
      email: email.toLowerCase(),
      organization: tenant.organizationId,
    })
    
    if (existingUser && existingUser.emailVerified) {
      throw new AppError('User with this email already exists and is verified in this organization', 400)
    }

    // Generate invite token (using resetToken field temporarily for invite flow)
    const inviteToken = crypto.randomBytes(32).toString('hex')
    const inviteExpires = new Date(Date.now() + 7 * 24 * 3600000) // 7 days

    let user
    if (existingUser) {
      // Update existing unverified user
      existingUser.resetToken = inviteToken
      existingUser.resetExpires = inviteExpires
      existingUser.invitedBy = token.sub as string
      existingUser.invitedAt = new Date()
      existingUser.name = name
      await existingUser.save()
      user = existingUser
    } else {
      // Create new user
      user = new User({
        email: email.toLowerCase(),
        name,
        role: ROLES.USER,
        emailVerified: false,
        resetToken: inviteToken,
        resetExpires: inviteExpires,
        invitedBy: token.sub as string,
        invitedAt: new Date(),
        organization: tenant.organizationId,
        organizations: [tenant.organizationId],
        // In case the compiled model still requires password (dev hot-reload), set a temporary one
        password: crypto.randomBytes(12).toString('hex'),
      })
      await user.save()
    }

    // Get inviter name for email
    const inviter = await User.findById(token.sub).select('name')
    const inviterName = inviter?.name || 'Administrator'

    // Send invitation email with single-step setup link
    const inviteLink = `${process.env.NEXTAUTH_URL}/setup-account?token=${inviteToken}`
    await sendCandidateInviteEmail(
      email.toLowerCase(),
      name,
      inviterName,
      inviteLink
    )

    apiLogger.info('Candidate invited successfully', {
      candidateEmail: email.toLowerCase(),
      candidateName: name,
      candidateId: user._id,
      isNewUser: !existingUser,
      invitedBy: token.sub,
      organizationId: tenant.organizationId,
    })

    // Notify HR who sent the invite
    await Notification.create({
      user: token.sub,
      title: 'Invitation sent',
      body: `Invitation sent to ${name} (${email.toLowerCase()})`,
      type: 'info',
      meta: { email, name },
    })

    return NextResponse.json(
      { 
        message: 'Invitation sent successfully',
        user: {
          _id: user._id,
          email: user.email,
          name: user.name,
          emailVerified: user.emailVerified,
          invitedAt: user.invitedAt,
        }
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

export const POST = withApiLogger(handlePOST)

