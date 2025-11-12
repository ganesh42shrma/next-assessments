import { NextRequest, NextResponse } from 'next/server'
import { SESClient, SendEmailCommand } from '@aws-sdk/client-ses'

const sesClient = new SESClient({
  region: process.env.AWS_REGION!,
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID!,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!,
  },
})

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { email, organizationName, location } = body

    // Validate required fields
    if (!email || !organizationName || !location) {
      return NextResponse.json(
        { error: 'All fields are required' },
        { status: 400 }
      )
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(email)) {
      return NextResponse.json(
        { error: 'Invalid email format' },
        { status: 400 }
      )
    }

    const htmlContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <title>New Demo Request</title>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: #00CC00; color: #1D1D1F; padding: 20px; text-align: center; }
          .content { padding: 20px; background: #f9fafb; }
          .info-box { background: white; padding: 15px; margin: 15px 0; border-left: 4px solid #00CC00; }
          .label { font-weight: bold; color: #666; }
          .value { margin-bottom: 10px; }
          .footer { padding: 20px; text-align: center; color: #666; font-size: 14px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>New Demo Request</h1>
          </div>
          <div class="content">
            <p>A new demo request has been submitted from the landing page:</p>
            <div class="info-box">
              <div class="value"><span class="label">Email:</span> ${email}</div>
              <div class="value"><span class="label">Organization Name:</span> ${organizationName}</div>
              <div class="value"><span class="label">Location:</span> ${location}</div>
            </div>
            <p style="margin-top: 20px;">Please reach out to the contact as soon as possible.</p>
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
        ToAddresses: ['support@machinehack.com'],
      },
      Message: {
        Subject: {
          Data: `New Demo Request from ${organizationName}`,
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

    await sesClient.send(command)

    return NextResponse.json({ message: 'Demo request submitted successfully' })
  } catch (error) {
    console.error('Error sending demo request email:', error)
    return NextResponse.json(
      { error: 'Failed to submit demo request' },
      { status: 500 }
    )
  }
}

