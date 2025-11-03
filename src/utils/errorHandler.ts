export class AppError extends Error {
  public statusCode: number
  public isOperational: boolean

  constructor(message: string, statusCode: number = 500, isOperational: boolean = true) {
    super(message)
    this.statusCode = statusCode
    this.isOperational = isOperational

    Error.captureStackTrace(this, this.constructor)
  }
}

export const handleError = (error: unknown) => {
  if (error instanceof AppError) {
    return {
      message: error.message,
      statusCode: error.statusCode,
      isOperational: error.isOperational,
    }
  }

  // Handle Zod validation errors
  if (typeof error === 'object' && error !== null && (error as any).name === 'ZodError') {
    const zerr = error as any
    const firstIssue = zerr.issues?.[0]
    return {
      message: firstIssue?.message || 'Validation Error',
      statusCode: 400,
      isOperational: true,
    }
  }

  // Handle Mongoose validation errors
  if (error instanceof Error && error.name === 'ValidationError') {
    const details = (error as any).errors
    const firstKey = details ? Object.keys(details)[0] : undefined
    const firstMsg = firstKey ? details[firstKey]?.message : undefined
    return {
      message: firstMsg || 'Validation Error',
      statusCode: 400,
      isOperational: true,
    }
  }

  // Handle Mongoose duplicate key errors
  if (error instanceof Error && error.name === 'MongoServerError' && (error as any).code === 11000) {
    return {
      message: 'Duplicate field value',
      statusCode: 400,
      isOperational: true,
    }
  }

  // Default error
  return {
    message: 'Internal Server Error',
    statusCode: 500,
    isOperational: false,
  }
}
