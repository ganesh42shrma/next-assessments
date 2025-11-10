import { NextRequest, NextResponse } from 'next/server'
import { getServerAuthToken } from '@/lib/authToken'
import { getPresignedImageUrl } from '@/lib/s3Client'
import { handleError, AppError } from '@/utils/errorHandler'

export async function POST(request: NextRequest) {
  try {
    const token = await getServerAuthToken(request)
    if (!token) {
      throw new AppError('Authentication required', 401)
    }

    const body = await request.json()
    const { s3Url, expiresIn } = body

    if (!s3Url) {
      return NextResponse.json({ error: 'S3 URL is required' }, { status: 400 })
    }

    // Validate S3 URL format
    if (!s3Url.startsWith('s3://')) {
      return NextResponse.json({ error: 'Invalid S3 URL format' }, { status: 400 })
    }

    const presignedUrl = await getPresignedImageUrl(s3Url, expiresIn || 3600)

    return NextResponse.json({ 
      success: true,
      url: presignedUrl
    })
  } catch (error) {
    const { message, statusCode } = handleError(error)
    return NextResponse.json({ error: message }, { status: statusCode })
  }
}

