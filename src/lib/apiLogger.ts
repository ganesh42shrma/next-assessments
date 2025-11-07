import { NextRequest, NextResponse } from 'next/server';
import logger from './logger';
import { getServerAuthToken } from './authToken';

/**
 * Interface for API log metadata
 */
interface ApiLogMetadata {
  method: string;
  url: string;
  pathname: string;
  searchParams: Record<string, string>;
  userId?: string;
  userEmail?: string;
  userRole?: string;
  organizationId?: string;
  statusCode?: number;
  duration?: number;
  requestBody?: any;
  responseBody?: any;
  error?: any;
  ip?: string;
  userAgent?: string;
}

/**
 * Sanitize sensitive data from objects
 */
function sanitizeData(data: any): any {
  if (!data) return data;
  
  const sensitiveFields = ['password', 'token', 'apiKey', 'secret', 'authorization', 'cookie'];
  
  if (typeof data === 'object' && !Array.isArray(data)) {
    const sanitized: any = {};
    for (const key in data) {
      const lowerKey = key.toLowerCase();
      if (sensitiveFields.some(field => lowerKey.includes(field))) {
        sanitized[key] = '[REDACTED]';
      } else if (typeof data[key] === 'object') {
        sanitized[key] = sanitizeData(data[key]);
      } else {
        sanitized[key] = data[key];
      }
    }
    return sanitized;
  }
  
  if (Array.isArray(data)) {
    return data.map(item => sanitizeData(item));
  }
  
  return data;
}

/**
 * Extract client IP address from request
 */
function getClientIp(request: NextRequest): string {
  const forwarded = request.headers.get('x-forwarded-for');
  const realIp = request.headers.get('x-real-ip');
  
  if (forwarded) {
    return forwarded.split(',')[0].trim();
  }
  
  if (realIp) {
    return realIp;
  }
  
  return 'unknown';
}

/**
 * Parse search params from URL
 */
function getSearchParams(url: URL): Record<string, string> {
  const params: Record<string, string> = {};
  url.searchParams.forEach((value, key) => {
    params[key] = value;
  });
  return params;
}

/**
 * Log API request details
 */
async function logRequest(request: NextRequest, requestBody?: any): Promise<Partial<ApiLogMetadata>> {
  const url = new URL(request.url);
  const token = await getServerAuthToken(request).catch(() => null);
  
  const metadata: Partial<ApiLogMetadata> = {
    method: request.method,
    url: request.url,
    pathname: url.pathname,
    searchParams: getSearchParams(url),
    ip: getClientIp(request),
    userAgent: request.headers.get('user-agent') || 'unknown',
  };
  
  if (token) {
    metadata.userId = token.sub;
    metadata.userEmail = token.email || undefined;
    metadata.userRole = token.role as string;
    metadata.organizationId = token.organizationId as string;
  }
  
  if (requestBody) {
    metadata.requestBody = sanitizeData(requestBody);
  }
  
  logger.http('API Request', metadata);
  
  return metadata;
}

/**
 * Log API response details
 */
function logResponse(
  metadata: Partial<ApiLogMetadata>,
  response: NextResponse,
  duration: number,
  responseBody?: any
): void {
  const logData = {
    ...metadata,
    statusCode: response.status,
    duration: `${duration}ms`,
  };
  
  if (responseBody) {
    logData.responseBody = sanitizeData(responseBody);
  }
  
  const level = response.status >= 500 ? 'error' : response.status >= 400 ? 'warn' : 'http';
  
  logger.log(level, `API Response - ${metadata.method} ${metadata.pathname}`, logData);
}

/**
 * Log API error
 */
function logError(
  metadata: Partial<ApiLogMetadata>,
  error: any,
  duration: number
): void {
  const logData = {
    ...metadata,
    duration: `${duration}ms`,
    error: {
      message: error.message,
      stack: error.stack,
      name: error.name,
    },
  };
  
  logger.error(`API Error - ${metadata.method} ${metadata.pathname}`, logData);
}

/**
 * Higher-order function to wrap API route handlers with logging
 */
export function withApiLogger<T extends (...args: any[]) => Promise<NextResponse>>(
  handler: T
): T {
  return (async (...args: any[]) => {
    const request = args[0] as NextRequest;
    const startTime = Date.now();
    
    let requestBody: any;
    let metadata: Partial<ApiLogMetadata> = {};
    
    try {
      // Clone the request to read the body without consuming it
      if (request.method !== 'GET' && request.method !== 'HEAD') {
        try {
          const clonedRequest = request.clone();
          requestBody = await clonedRequest.json();
        } catch (e) {
          // Body might not be JSON or might be empty
          requestBody = null;
        }
      }
      
      // Log the incoming request
      metadata = await logRequest(request, requestBody);
      
      // Call the actual handler
      const response = await handler(...args);
      
      const duration = Date.now() - startTime;
      
      // Try to extract response body for logging
      let responseBody: any;
      try {
        const clonedResponse = response.clone();
        responseBody = await clonedResponse.json();
      } catch (e) {
        // Response might not be JSON
        responseBody = null;
      }
      
      // Log the response
      logResponse(metadata, response, duration, responseBody);
      
      return response;
    } catch (error) {
      const duration = Date.now() - startTime;
      
      // Log the error
      logError(metadata, error, duration);
      
      // Re-throw the error to be handled by the original error handler
      throw error;
    }
  }) as T;
}

/**
 * Manual logging functions for custom use cases
 */
export const apiLogger = {
  /**
   * Log a custom API event
   */
  log: (message: string, metadata?: Record<string, any>) => {
    logger.http(message, sanitizeData(metadata));
  },
  
  /**
   * Log API info
   */
  info: (message: string, metadata?: Record<string, any>) => {
    logger.info(message, sanitizeData(metadata));
  },
  
  /**
   * Log API warning
   */
  warn: (message: string, metadata?: Record<string, any>) => {
    logger.warn(message, sanitizeData(metadata));
  },
  
  /**
   * Log API error
   */
  error: (message: string, error?: any, metadata?: Record<string, any>) => {
    logger.error(message, {
      ...sanitizeData(metadata),
      error: error ? {
        message: error.message,
        stack: error.stack,
        name: error.name,
      } : undefined,
    });
  },
  
  /**
   * Log API debug information
   */
  debug: (message: string, metadata?: Record<string, any>) => {
    logger.debug(message, sanitizeData(metadata));
  },
};

export default withApiLogger;

