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

  // Handle Mongoose validation errors
  if (error instanceof Error && error.name === 'ValidationError') {
    return {
      message: 'Validation Error',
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
