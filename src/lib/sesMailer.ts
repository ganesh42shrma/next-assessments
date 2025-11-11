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
  resetToken: string,
  options?: {
    duration?: number
    description?: string
    expiresAt?: Date | string
  }
) {
  const inviteLink = `${process.env.NEXTAUTH_URL}/setup-account?token=${resetToken}`
  
  // Format duration
  const durationText = options?.duration ? `${options.duration} minutes` : ''
  
  // Format expiry date
  let expiresAtText = ''
  if (options?.expiresAt) {
    const expiryDate = typeof options.expiresAt === 'string' ? new Date(options.expiresAt) : options.expiresAt
    expiresAtText = expiryDate.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  const { subject, html } = await resolveTemplate('invite', {
    name,
    assessmentTitle,
    inviteLink,
    loginLink,
    duration: durationText,
    description: options?.description || '',
    expiresAt: expiresAtText,
  }, {
    subject: `Assessment Invitation: ${assessmentTitle}`,
    html: `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 0; background-color: #f4f4f4; }
    .container { max-width: 600px; margin: 20px auto; background: #ffffff; border-radius: 8px; overflow: hidden; box-shadow: 0 2px 4px rgba(0,0,0,0.1); }
    .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px 20px; text-align: center; }
    .header h1 { margin: 0; font-size: 24px; }
    .content { padding: 30px 20px; }
    .content h2 { color: #333; margin-top: 0; }
    .info-box { background: #f8f9fa; border-left: 4px solid #667eea; padding: 15px; margin: 20px 0; border-radius: 4px; }
    .info-box p { margin: 8px 0; }
    .info-box strong { color: #667eea; }
    .button-container { text-align: center; margin: 30px 0; }
    .button { display: inline-block; padding: 12px 30px; background: #667eea; color: white; text-decoration: none; border-radius: 5px; font-weight: bold; }
    .button:hover { background: #5568d3; }
    .footer { background: #f8f9fa; padding: 20px; text-align: center; color: #666; font-size: 12px; border-top: 1px solid #e0e0e0; }
    .instructions { background: #fff3cd; border-left: 4px solid #ffc107; padding: 15px; margin: 20px 0; border-radius: 4px; }
    .instructions h3 { margin-top: 0; color: #856404; }
    .instructions ul { margin: 10px 0; padding-left: 20px; }
    .instructions li { margin: 5px 0; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>Assessment Invitation</h1>
    </div>
    <div class="content">
      <h2>Hello ${name}!</h2>
      <p>You have been invited to complete an assessment on our platform.</p>
      
      <div class="info-box">
        <p><strong>Assessment Title:</strong> ${assessmentTitle}</p>
      </div>

      <div class="instructions">
        <h3>Instructions:</h3>
        <ul>
          <li>Click the button below to access your assessment</li>
          <li>Make sure you have a stable internet connection</li>
          <li>Complete all questions within the allocated time</li>
          <li>Review your answers before submitting</li>
        </ul>
      </div>

      <div class="button-container">
        <a href="${loginLink}" class="button">Start Assessment</a>
      </div>

      <p style="margin-top: 30px; color: #666; font-size: 14px;">
        If you haven't set up your account yet, please use the link below to create your account first:
      </p>
      <p style="text-align: center;">
        <a href="${inviteLink}" style="color: #667eea; text-decoration: underline;">Set up your account</a>
      </p>
    </div>
    <div class="footer">
      <p>This is an automated message. Please do not reply to this email.</p>
      <p>If you have any questions, please contact your administrator.</p>
    </div>
  </div>
</body>
</html>`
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
    html: `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 0; background-color: #f4f4f4; }
    .container { max-width: 600px; margin: 20px auto; background: #ffffff; border-radius: 8px; overflow: hidden; box-shadow: 0 2px 4px rgba(0,0,0,0.1); }
    .header { background: linear-gradient(135deg, #f59e0b 0%, #d97706 100%); color: white; padding: 30px 20px; text-align: center; }
    .header h1 { margin: 0; font-size: 24px; }
    .content { padding: 30px 20px; }
    .content h2 { color: #333; margin-top: 0; }
    .warning-box { background: #fef3c7; border-left: 4px solid #f59e0b; padding: 15px; margin: 20px 0; border-radius: 4px; }
    .warning-box p { margin: 8px 0; color: #92400e; }
    .button-container { text-align: center; margin: 30px 0; }
    .button { display: inline-block; padding: 12px 30px; background: #f59e0b; color: white; text-decoration: none; border-radius: 5px; font-weight: bold; }
    .button:hover { background: #d97706; }
    .footer { background: #f8f9fa; padding: 20px; text-align: center; color: #666; font-size: 12px; border-top: 1px solid #e0e0e0; }
    .security-note { background: #fee2e2; border-left: 4px solid #ef4444; padding: 15px; margin: 20px 0; border-radius: 4px; }
    .security-note p { margin: 8px 0; color: #991b1b; font-size: 14px; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>Password Reset Request</h1>
    </div>
    <div class="content">
      <h2>Hello!</h2>
      <p>We received a request to reset your password. If you made this request, click the button below to create a new password.</p>
      
      <div class="warning-box">
        <p><strong>Important:</strong> This password reset link will expire in 1 hour for security reasons.</p>
      </div>

      <div class="button-container">
        <a href="${resetLink}" class="button">Reset Password</a>
      </div>

      <p style="margin-top: 30px; color: #666; font-size: 14px;">
        If the button doesn't work, you can copy and paste this link into your browser:
      </p>
      <p style="word-break: break-all; color: #667eea; font-size: 12px; text-align: center;">
        ${resetLink}
      </p>

      <div class="security-note">
        <p><strong>Didn't request this?</strong> If you didn't request a password reset, please ignore this email. Your password will remain unchanged. If you're concerned about your account security, please contact support immediately.</p>
      </div>
    </div>
    <div class="footer">
      <p>This is an automated message. Please do not reply to this email.</p>
      <p>For security reasons, never share your password reset link with anyone.</p>
    </div>
  </div>
</body>
</html>`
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
    html: `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 0; background-color: #f4f4f4; }
    .container { max-width: 600px; margin: 20px auto; background: #ffffff; border-radius: 8px; overflow: hidden; box-shadow: 0 2px 4px rgba(0,0,0,0.1); }
    .header { background: linear-gradient(135deg, #10b981 0%, #059669 100%); color: white; padding: 30px 20px; text-align: center; }
    .header h1 { margin: 0; font-size: 24px; }
    .content { padding: 30px 20px; }
    .content h2 { color: #333; margin-top: 0; }
    .info-box { background: #ecfdf5; border-left: 4px solid #10b981; padding: 15px; margin: 20px 0; border-radius: 4px; }
    .info-box p { margin: 8px 0; color: #065f46; }
    .button-container { text-align: center; margin: 30px 0; }
    .button { display: inline-block; padding: 12px 30px; background: #10b981; color: white; text-decoration: none; border-radius: 5px; font-weight: bold; }
    .button:hover { background: #059669; }
    .footer { background: #f8f9fa; padding: 20px; text-align: center; color: #666; font-size: 12px; border-top: 1px solid #e0e0e0; }
    .security-note { background: #fef3c7; border-left: 4px solid #f59e0b; padding: 15px; margin: 20px 0; border-radius: 4px; }
    .security-note p { margin: 8px 0; color: #92400e; font-size: 14px; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>Verify Your Email Address</h1>
    </div>
    <div class="content">
      <h2>Hello ${name}!</h2>
      <p>Thank you for signing up! To complete your registration and secure your account, please verify your email address.</p>
      
      <div class="info-box">
        <p><strong>Why verify your email?</strong></p>
        <p>Email verification helps us ensure the security of your account and allows you to receive important notifications about your assessments.</p>
      </div>

      <div class="button-container">
        <a href="${verificationLink}" class="button">Verify Email Address</a>
      </div>

      <p style="margin-top: 30px; color: #666; font-size: 14px;">
        If the button doesn't work, you can copy and paste this link into your browser:
      </p>
      <p style="word-break: break-all; color: #667eea; font-size: 12px; text-align: center;">
        ${verificationLink}
      </p>

      <div class="security-note">
        <p><strong>Security Note:</strong> This verification link will expire in 24 hours. If you didn't create an account, please ignore this email.</p>
      </div>
    </div>
    <div class="footer">
      <p>This is an automated message. Please do not reply to this email.</p>
      <p>If you have any questions, please contact support.</p>
    </div>
  </div>
</body>
</html>`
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
    html: `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 0; background-color: #f4f4f4; }
    .container { max-width: 600px; margin: 20px auto; background: #ffffff; border-radius: 8px; overflow: hidden; box-shadow: 0 2px 4px rgba(0,0,0,0.1); }
    .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px 20px; text-align: center; }
    .header h1 { margin: 0; font-size: 24px; }
    .content { padding: 30px 20px; }
    .content h2 { color: #333; margin-top: 0; }
    .welcome-box { background: #e7f3ff; border-left: 4px solid #2196F3; padding: 15px; margin: 20px 0; border-radius: 4px; }
    .button-container { text-align: center; margin: 30px 0; }
    .button { display: inline-block; padding: 12px 30px; background: #667eea; color: white; text-decoration: none; border-radius: 5px; font-weight: bold; }
    .button:hover { background: #5568d3; }
    .footer { background: #f8f9fa; padding: 20px; text-align: center; color: #666; font-size: 12px; border-top: 1px solid #e0e0e0; }
    .features { background: #f8f9fa; padding: 20px; margin: 20px 0; border-radius: 4px; }
    .features h3 { margin-top: 0; color: #333; }
    .features ul { margin: 10px 0; padding-left: 20px; }
    .features li { margin: 8px 0; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>Welcome to Our Platform!</h1>
    </div>
    <div class="content">
      <h2>Hello ${name}!</h2>
      
      <div class="welcome-box">
        <p><strong>${invitedBy}</strong> has invited you to join our assessment platform.</p>
      </div>

      <p>You're receiving this invitation because you've been selected to participate in our assessment program. Our platform provides a comprehensive environment for technical and professional evaluations.</p>

      <div class="features">
        <h3>What you can do on our platform:</h3>
        <ul>
          <li>Complete assessments and coding challenges</li>
          <li>Receive detailed feedback on your performance</li>
          <li>Track your progress and results</li>
          <li>Access your assessment history</li>
        </ul>
      </div>

      <div class="button-container">
        <a href="${inviteLink}" class="button">Accept Invitation & Set Up Account</a>
      </div>

      <p style="margin-top: 30px; color: #666; font-size: 14px;">
        Click the button above to create your account and get started. The invitation link will expire in 7 days.
      </p>
    </div>
    <div class="footer">
      <p>This is an automated message. Please do not reply to this email.</p>
      <p>If you have any questions, please contact ${invitedBy} or your administrator.</p>
    </div>
  </div>
</body>
</html>`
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
  
  const { subject, html } = await resolveTemplate('results', {
    name,
    assignmentTitle,
    score: String(score),
    maxScore: String(maxScore),
    percentage: String(percentage),
  }, {
    subject: `Assessment Results: ${assignmentTitle}`,
    html: `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 0; background-color: #f4f4f4; }
    .container { max-width: 600px; margin: 20px auto; background: #ffffff; border-radius: 8px; overflow: hidden; box-shadow: 0 2px 4px rgba(0,0,0,0.1); }
    .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px 20px; text-align: center; }
    .header h1 { margin: 0; font-size: 24px; }
    .content { padding: 30px 20px; }
    .content h2 { color: #333; margin-top: 0; }
    .score-container { text-align: center; margin: 30px 0; }
    .score-circle { display: inline-block; width: 120px; height: 120px; border-radius: 50%; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; display: flex; align-items: center; justify-content: center; flex-direction: column; margin: 0 auto; }
    .score-value { font-size: 36px; font-weight: bold; }
    .score-label { font-size: 14px; opacity: 0.9; }
    .info-box { background: #f8f9fa; border-left: 4px solid #667eea; padding: 15px; margin: 20px 0; border-radius: 4px; }
    .info-box p { margin: 8px 0; }
    .info-box strong { color: #667eea; }
    .button-container { text-align: center; margin: 30px 0; }
    .button { display: inline-block; padding: 12px 30px; background: #667eea; color: white; text-decoration: none; border-radius: 5px; font-weight: bold; }
    .button:hover { background: #5568d3; }
    .footer { background: #f8f9fa; padding: 20px; text-align: center; color: #666; font-size: 12px; border-top: 1px solid #e0e0e0; }
    .performance-badge { display: inline-block; padding: 8px 16px; border-radius: 20px; font-size: 14px; font-weight: bold; margin-top: 10px; }
    .excellent { background: #d1fae5; color: #065f46; }
    .good { background: #dbeafe; color: #1e40af; }
    .fair { background: #fef3c7; color: #92400e; }
    .needs-improvement { background: #fee2e2; color: #991b1b; }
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
      
      <div class="score-container">
        <div class="score-circle">
          <div class="score-value">${score}/${maxScore}</div>
          <div class="score-label">Your Score</div>
        </div>
      </div>

      <div class="info-box">
        <p><strong>Assessment:</strong> ${assignmentTitle}</p>
        <p><strong>Score:</strong> ${score} out of ${maxScore} points</p>
        <p><strong>Percentage:</strong> ${percentage}%</p>
      </div>

      <p style="text-align: center; margin: 30px 0;">
        <strong>Log in to your account</strong> to view detailed feedback, review your answers, and see suggestions for improvement.
      </p>

      <div class="button-container">
        <a href="#" class="button" style="pointer-events: none; opacity: 0.7;">View Detailed Results</a>
      </div>

      <p style="margin-top: 30px; color: #666; font-size: 14px; text-align: center;">
        Thank you for completing the assessment! We appreciate your time and effort.
      </p>
    </div>
    <div class="footer">
      <p>This is an automated message. Please do not reply to this email.</p>
      <p>If you have any questions about your results, please contact your administrator.</p>
    </div>
  </div>
</body>
</html>`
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
    logError('Failed to send results email', { error, to, assignmentTitle })
    throw new AppError('Failed to send results email', 500)
  }
}
