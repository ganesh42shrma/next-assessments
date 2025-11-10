import { SESClient, SendEmailCommand } from '@aws-sdk/client-ses'
import connectDB from '@/lib/db'
import EmailTemplate from '@/models/EmailTemplate'
import { AppError } from '@/utils/errorHandler'
import { logError } from '@/lib/logging'

const sesClient = new SESClient({
  region: process.env.AWS_REGION!,
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID!,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!,
  },
})

export async function sendInviteEmail(
  to: string,
  name: string,
  assessmentTitle: string,
  loginLink: string,
  resetToken: string
) {
  const inviteLink = `${process.env.NEXTAUTH_URL}/setup-account?token=${resetToken}`

  const { subject, html } = await resolveTemplate('invite', {
    name,
    assessmentTitle,
    inviteLink,
    loginLink,
  }, {
    subject: `Assessment Invitation: ${assessmentTitle}`,
    html: `<!DOCTYPE html><html><body><h1>Assessment Invitation</h1><p>Hello ${name},</p><p>You have been invited to take ${assessmentTitle}.</p><p><a href="${loginLink}">Open your assessment preview</a></p></body></html>`
  })

  const command = new SendEmailCommand({
    Source: process.env.AWS_SES_FROM_EMAIL!,
    Destination: {
      ToAddresses: [to],
    },
    Message: {
      Subject: { Data: subject, Charset: 'UTF-8' },
      Body: { Html: { Data: html, Charset: 'UTF-8' } },
    },
  })

  try {
    const result = await sesClient.send(command)
    return result
  } catch (error) {
    logError('Failed to send invitation email', { error, to, templateKey: 'invite' })
    throw new AppError('Failed to send invitation email', 500)
  }
}

export async function sendPasswordResetEmail(to: string, resetLink: string) {
  const { subject, html } = await resolveTemplate('password_reset', { resetLink }, {
    subject: 'Password Reset Request',
    html: `<!DOCTYPE html><html><body><h1>Password Reset Request</h1><p>Click below:</p><a href="${resetLink}">Reset Password</a></body></html>`
  })

  const command = new SendEmailCommand({
    Source: process.env.AWS_SES_FROM_EMAIL!,
    Destination: {
      ToAddresses: [to],
    },
    Message: { Subject: { Data: subject, Charset: 'UTF-8' }, Body: { Html: { Data: html, Charset: 'UTF-8' } } },
  })

  try {
    const result = await sesClient.send(command)
    return result
  } catch (error) {
    logError('Failed to send password reset email', { error, to })
    throw new AppError('Failed to send password reset email', 500)
  }
}

export async function sendEmailVerificationEmail(
  to: string,
  name: string,
  verificationLink: string
) {
  const { subject, html } = await resolveTemplate('email_verification', { name, verificationLink }, {
    subject: 'Verify Your Email Address',
    html: `<!DOCTYPE html><html><body><h1>Verify Your Email</h1><p>Hello ${name},</p><a href="${verificationLink}">Verify Email</a></body></html>`
  })

  const command = new SendEmailCommand({
    Source: process.env.AWS_SES_FROM_EMAIL!,
    Destination: {
      ToAddresses: [to],
    },
    Message: { Subject: { Data: subject, Charset: 'UTF-8' }, Body: { Html: { Data: html, Charset: 'UTF-8' } } },
  })

  try {
    const result = await sesClient.send(command)
    return result
  } catch (error) {
    logError('Failed to send email verification', { error, to })
    throw new AppError('Failed to send email verification email', 500)
  }
}

export async function sendCandidateInviteEmail(
  to: string,
  name: string,
  invitedBy: string,
  inviteLink: string
) {
  const { subject, html } = await resolveTemplate('candidate_invite', { name, invitedBy, inviteLink }, {
    subject: "You've Been Invited to Join Our Platform",
    html: `<!DOCTYPE html><html><body><h1>You've Been Invited!</h1><p>Hello ${name}, invited by ${invitedBy}.</p><a href="${inviteLink}">Accept Invitation</a></body></html>`
  })

  const command = new SendEmailCommand({
    Source: process.env.AWS_SES_FROM_EMAIL!,
    Destination: {
      ToAddresses: [to],
    },
    Message: { Subject: { Data: subject, Charset: 'UTF-8' }, Body: { Html: { Data: html, Charset: 'UTF-8' } } },
  })

  try {
    const result = await sesClient.send(command)
    return result
  } catch (error) {
    logError('Failed to send candidate invitation email', { error, to })
    throw new AppError('Failed to send candidate invitation email', 500)
  }
}

// Helper: load template by key, interpolate variables, with defaults
async function resolveTemplate(
  key: string,
  vars: Record<string, string>,
  fallback: { subject: string; html: string }
): Promise<{ subject: string; html: string }> {
  try {
    await connectDB()
    const doc = (await EmailTemplate.findOne({ key }).lean()) as any
    const subject = interpolate(doc?.subject || fallback.subject, vars)
    const html = interpolate(doc?.html || fallback.html, vars)
    return { subject, html }
  } catch {
    return { subject: interpolate(fallback.subject, vars), html: interpolate(fallback.html, vars) }
  }
}

function interpolate(template: string, vars: Record<string, string>) {
  return template.replace(/{{\s*(\w+)\s*}}/g, (_, k) => (vars[k] ?? ''))
}

export async function sendResultsEmail(
  to: string,
  name: string,
  assignmentTitle: string,
  score: number,
  maxScore: number
) {
  const percentage = Math.round((score / maxScore) * 100)
  
  const htmlContent = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <title>Assessment Results</title>
      <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background: #059669; color: white; padding: 20px; text-align: center; }
        .content { padding: 20px; background: #f9fafb; }
        .score { font-size: 24px; font-weight: bold; color: #059669; text-align: center; margin: 20px 0; }
        .footer { padding: 20px; text-align: center; color: #666; font-size: 14px; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>Assessment Results</h1>
        </div>
        <div class="content">
          <h2>Hello ${name}!</h2>
          <p>Your assessment results for <strong>${assignmentTitle}</strong> are ready.</p>
          <div class="score">
            Score: ${score}/${maxScore} (${percentage}%)
          </div>
          <p>Please log in to your account to view detailed feedback and suggestions for improvement.</p>
          <p>Thank you for completing the assessment!</p>
        </div>
        <div class="footer">
          <p>This is an automated message. Please do not reply to this email.</p>
        </div>
      </div>
    </body>
    </html>
  `

  const command = new SendEmailCommand({
    Source: process.env.AWS_SES_FROM_EMAIL!,
    Destination: {
      ToAddresses: [to],
    },
    Message: {
      Subject: {
        Data: `Assessment Results: ${assignmentTitle}`,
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
    const result = await sesClient.send(command)
    return result
  } catch (error) {
    logError('Failed to send results email', { error, to, assignmentTitle })
    throw new AppError('Failed to send results email', 500)
  }
}
