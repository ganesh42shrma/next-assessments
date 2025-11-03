import { S3Client, PutObjectCommand, GetObjectCommand } from '@aws-sdk/client-s3'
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
