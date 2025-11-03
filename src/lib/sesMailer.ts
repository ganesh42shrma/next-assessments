import { SESClient, SendEmailCommand } from '@aws-sdk/client-ses'
import { AppError } from '@/utils/errorHandler'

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
  const inviteLink = `${process.env.NEXTAUTH_URL}/invite?token=${resetToken}`
  
  const htmlContent = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <title>Assessment Invitation</title>
      <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background: #2563eb; color: white; padding: 20px; text-align: center; }
        .content { padding: 20px; background: #f9fafb; }
        .button { display: inline-block; padding: 12px 24px; background: #2563eb; color: white; text-decoration: none; border-radius: 6px; margin: 10px 0; }
        .footer { padding: 20px; text-align: center; color: #666; font-size: 14px; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>Assessment Invitation</h1>
        </div>
        <div class="content">
          <h2>Hello ${name}!</h2>
          <p>You have been invited to take an assessment: <strong>${assessmentTitle}</strong></p>
          <p>Please click the button below to accept the invitation and set your password.</p>
          <a href="${inviteLink}" class="button">Accept invitation</a>
          <p><strong>Login Link:</strong> <a href="${loginLink}">${loginLink}</a></p>
          <p>If you have any questions, please contact your administrator.</p>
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
        Data: `Assessment Invitation: ${assessmentTitle}`,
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
    throw new AppError('Failed to send invitation email', 500)
  }
}

export async function sendPasswordResetEmail(to: string, resetLink: string) {
  const htmlContent = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <title>Password Reset</title>
      <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background: #dc2626; color: white; padding: 20px; text-align: center; }
        .content { padding: 20px; background: #f9fafb; }
        .button { display: inline-block; padding: 12px 24px; background: #dc2626; color: white; text-decoration: none; border-radius: 6px; margin: 10px 0; }
        .footer { padding: 20px; text-align: center; color: #666; font-size: 14px; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>Password Reset Request</h1>
        </div>
        <div class="content">
          <p>You requested a password reset for your assessment account.</p>
          <p>Click the button below to reset your password:</p>
          <a href="${resetLink}" class="button">Reset Password</a>
          <p>This link will expire in 1 hour for security reasons.</p>
          <p>If you didn't request this reset, please ignore this email.</p>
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
        Data: 'Password Reset Request',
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
    throw new AppError('Failed to send password reset email', 500)
  }
}

export async function sendResultsEmail(
  to: string,
  name: string,
  assignmentTitle: string,
  score: number,
  maxScore: number,
  pdfAttachment?: Buffer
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
    throw new AppError('Failed to send results email', 500)
  }
}
