import { NextRequest, NextResponse } from 'next/server'
import { getServerAuthToken } from '@/lib/authToken'
import { AppError, handleError } from '@/utils/errorHandler'
import { SESClient, SendEmailCommand } from '@aws-sdk/client-ses'
import { withApiLogger, apiLogger } from '@/lib/apiLogger'

const sesClient = new SESClient({
  region: process.env.AWS_REGION!,
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID!,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!,
  },
})

async function handlePOST(request: NextRequest) {
  try {
    const token = await getServerAuthToken(request)
    if (!token) throw new AppError('Authentication required', 401)

    const body = await request.json()
    const to = String(body?.to || '')
    if (!to || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) {
      throw new AppError('Valid email is required', 400)
    }

    const htmlContent = `
      <!DOCTYPE html>
      <html><body>
        <h2>Test Email</h2>
        <p>This is a test email from the MachineHack Enterprise settings.</p>
      </body></html>
    `

    const command = new SendEmailCommand({
      Source: process.env.AWS_SES_FROM_EMAIL!,
      Destination: { ToAddresses: [to] },
      Message: {
        Subject: { Data: 'MachineHack Enterprise: Test Email', Charset: 'UTF-8' },
        Body: { Html: { Data: htmlContent, Charset: 'UTF-8' } },
      },
    })

    await sesClient.send(command)
    
    apiLogger.info('Test email sent', {
      to,
      sentBy: token.sub,
    })
    
    return NextResponse.json({ message: 'Test email sent' })
  } catch (error) {
    const { message, statusCode } = handleError(error)
    return NextResponse.json({ error: message }, { status: statusCode })
  }
}

export const POST = withApiLogger(handlePOST)





