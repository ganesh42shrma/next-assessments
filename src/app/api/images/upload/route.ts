import { NextRequest, NextResponse } from 'next/server'
import { getServerAuthToken } from '@/lib/authToken'
import { uploadImage } from '@/lib/s3Client'
import { handleError, AppError } from '@/utils/errorHandler'

export async function POST(request: NextRequest) {
  try {
    const token = await getServerAuthToken(request)
    if (!token) {
      throw new AppError('Authentication required', 401)
    }

    const formData = await request.formData()
    const file = formData.get('file') as File

    if (!file) {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 })
    }

    // Validate file type
    if (!file.type.startsWith('image/')) {
      return NextResponse.json({ error: 'File must be an image' }, { status: 400 })
    }

    // Validate file size (max 10MB)
    const maxSize = 10 * 1024 * 1024 // 10MB
    if (file.size > maxSize) {
      return NextResponse.json({ error: 'File size must be less than 10MB' }, { status: 400 })
    }

    // Convert file to buffer
    const arrayBuffer = await file.arrayBuffer()
    const buffer = Buffer.from(arrayBuffer)

    // Upload to S3
    const userId = (token.userId || token.email) as string | undefined
    const s3Url = await uploadImage(buffer, userId, file.type)

    return NextResponse.json({ 
      success: true,
      s3Url,
      message: 'Image uploaded successfully'
    })
  } catch (error) {
    const { message, statusCode } = handleError(error)
    return NextResponse.json({ error: message }, { status: statusCode })
  }
}

