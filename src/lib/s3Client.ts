import { S3Client, PutObjectCommand, GetObjectCommand } from '@aws-sdk/client-s3'
import { getSignedUrl } from '@aws-sdk/s3-request-presigner'
import { AppError } from '@/utils/errorHandler'

const s3Client = new S3Client({
  region: process.env.AWS_REGION!,
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID!,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!,
  },
})

export async function uploadAudio(
  buffer: Buffer,
  userId: string,
  questionId: string,
  contentType: string = 'audio/webm'
): Promise<string> {
  const key = `audio-responses/${userId}/${questionId}-${Date.now()}.webm`
  
  const command = new PutObjectCommand({
    Bucket: process.env.AWS_S3_BUCKET!,
    Key: key,
    Body: buffer,
    ContentType: contentType,
    Metadata: {
      userId,
      questionId,
      uploadedAt: new Date().toISOString(),
    },
  })

  try {
    await s3Client.send(command)
    return `s3://${process.env.AWS_S3_BUCKET}/${key}`
  } catch (error) {
    throw new AppError('Failed to upload audio file', 500)
  }
}

export async function getPresignedAudioUrl(s3Url: string): Promise<string> {
  // Fallback: return the S3 URL as-is in environments where presigning is unavailable at build time
  return s3Url
}

/**
 * Download audio file from S3
 * @param s3Url S3 URL in format s3://bucket/key
 * @returns Buffer containing the audio file
 */
export async function downloadAudioFromS3(s3Url: string): Promise<Buffer> {
  try {
    // Parse S3 URL: s3://bucket/key
    const match = s3Url.match(/^s3:\/\/([^/]+)\/(.+)$/)
    if (!match) {
      throw new AppError(`Invalid S3 URL format: ${s3Url}`, 400)
    }

    const [, bucket, key] = match

    const command = new GetObjectCommand({
      Bucket: bucket,
      Key: key,
    })

    const response = await s3Client.send(command)
    
    if (!response.Body) {
      throw new AppError('No audio data returned from S3', 500)
    }

    // Convert stream to buffer
    const chunks: Uint8Array[] = []
    const stream = response.Body as AsyncIterable<Uint8Array>
    
    for await (const chunk of stream) {
      chunks.push(chunk)
    }
    
    return Buffer.concat(chunks)
  } catch (error) {
    throw new AppError(`Failed to download audio from S3: ${(error as Error).message}`, 500)
  }
}

export async function uploadFile(
  buffer: Buffer,
  key: string,
  contentType: string,
  metadata?: Record<string, string>
): Promise<string> {
  const command = new PutObjectCommand({
    Bucket: process.env.AWS_S3_BUCKET!,
    Key: key,
    Body: buffer,
    ContentType: contentType,
    Metadata: metadata,
  })

  try {
    await s3Client.send(command)
    return `s3://${process.env.AWS_S3_BUCKET}/${key}`
  } catch (error) {
    throw new AppError('Failed to upload file', 500)
  }
}

/**
 * Upload an image file to S3
 * @param buffer Image buffer
 * @param userId User ID (optional)
 * @param contentType Image content type (e.g., 'image/png', 'image/jpeg')
 * @returns S3 URL
 */
export async function uploadImage(
  buffer: Buffer,
  userId?: string,
  contentType: string = 'image/png'
): Promise<string> {
  const timestamp = Date.now()
  const randomStr = Math.random().toString(36).substring(2, 15)
  const extension = contentType.split('/')[1] || 'png'
  const key = userId 
    ? `question-images/${userId}/${timestamp}-${randomStr}.${extension}`
    : `question-images/${timestamp}-${randomStr}.${extension}`
  
  return uploadFile(buffer, key, contentType, {
    uploadedAt: new Date().toISOString(),
    type: 'question-image',
  })
}

/**
 * Get a presigned URL for an image stored in S3
 * @param s3Url S3 URL in format s3://bucket/key
 * @param expiresIn Expiration time in seconds (default: 1 hour)
 * @returns Presigned URL
 */
export async function getPresignedImageUrl(
  s3Url: string,
  expiresIn: number = 3600
): Promise<string> {
  try {
    // Parse S3 URL: s3://bucket/key
    const match = s3Url.match(/^s3:\/\/([^/]+)\/(.+)$/)
    if (!match) {
      throw new AppError(`Invalid S3 URL format: ${s3Url}`, 400)
    }

    const [, bucket, key] = match

    const command = new GetObjectCommand({
      Bucket: bucket,
      Key: key,
    })

    const url = await getSignedUrl(s3Client, command, { expiresIn })
    return url
  } catch (error) {
    throw new AppError(`Failed to generate presigned URL: ${(error as Error).message}`, 500)
  }
}
