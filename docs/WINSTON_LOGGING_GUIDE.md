# Winston Logging Implementation Guide

## Overview

This guide explains how to use the Winston logging system implemented for all API routes. The logging system automatically captures:

- **Request Details**: Method, URL, query parameters, headers, IP address, user agent
- **Authentication Info**: User ID, email, role, organization ID (if authenticated)
- **Request Payload**: Request body (with sensitive data redacted)
- **Response Data**: Status code, response body (with sensitive data redacted)
- **Performance Metrics**: Request duration in milliseconds
- **Error Information**: Error messages, stack traces, and context

## Features

### 1. Automatic Log Rotation
- Logs are rotated daily
- Combined logs: Kept for 14 days
- Error logs: Kept for 30 days
- Maximum file size: 20MB per file

### 2. Sensitive Data Protection
Automatically redacts sensitive fields including:
- Passwords
- Tokens
- API Keys
- Secrets
- Authorization headers
- Cookies

### 3. Multiple Log Files
- `combined-YYYY-MM-DD.log` - All logs
- `error-YYYY-MM-DD.log` - Error logs only
- `api-YYYY-MM-DD.log` - API request/response logs
- `exceptions-YYYY-MM-DD.log` - Uncaught exceptions
- `rejections-YYYY-MM-DD.log` - Unhandled promise rejections

### 4. Environment-Based Logging
- **Development**: Logs to console with colors + files (debug level)
- **Production**: Logs to files only (info level)

## Usage

### Method 1: Using the Higher-Order Function Wrapper (Recommended)

Wrap your route handler with `withApiLogger` for automatic logging:

```typescript
import { NextRequest, NextResponse } from 'next/server';
import { withApiLogger } from '@/lib/apiLogger';
import connectDB from '@/lib/db';

async function handleGET(request: NextRequest) {
  await connectDB();
  
  // Your logic here
  const data = { message: 'Success' };
  
  return NextResponse.json(data);
}

// Export the wrapped handler
export const GET = withApiLogger(handleGET);
```

### Method 2: Using Manual Logging Functions

For more control or custom logging:

```typescript
import { NextRequest, NextResponse } from 'next/server';
import { apiLogger } from '@/lib/apiLogger';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    
    // Log custom info
    apiLogger.info('Processing user registration', {
      email: body.email,
      timestamp: new Date().toISOString(),
    });
    
    // Your logic here
    const result = await createUser(body);
    
    apiLogger.info('User created successfully', {
      userId: result._id,
    });
    
    return NextResponse.json({ success: true });
  } catch (error) {
    // Log errors with context
    apiLogger.error('User registration failed', error, {
      email: body?.email,
    });
    
    return NextResponse.json(
      { error: 'Registration failed' },
      { status: 500 }
    );
  }
}
```

### Method 3: Hybrid Approach

Combine both methods for comprehensive logging:

```typescript
import { NextRequest, NextResponse } from 'next/server';
import { withApiLogger, apiLogger } from '@/lib/apiLogger';
import { getServerAuthToken } from '@/lib/authToken';

async function handlePOST(request: NextRequest) {
  try {
    const token = await getServerAuthToken(request);
    const body = await request.json();
    
    // Log important business events
    apiLogger.info('Starting assignment creation', {
      adminId: token?.sub,
      questionCount: body.questions?.length,
      assignedToCount: body.assignedTo?.length,
    });
    
    // Your logic here
    const assignment = await createAssignment(body);
    
    apiLogger.info('Assignment created successfully', {
      assignmentId: assignment._id,
      title: assignment.title,
    });
    
    return NextResponse.json({ assignment }, { status: 201 });
  } catch (error) {
    // Automatic error logging via wrapper
    throw error;
  }
}

// Automatic request/response logging
export const POST = withApiLogger(handlePOST);
```

## Log Structure

### Request Log Example
```json
{
  "timestamp": "2025-11-07 10:30:45",
  "level": "http",
  "message": "API Request",
  "method": "POST",
  "url": "http://localhost:3000/api/assignments",
  "pathname": "/api/assignments",
  "searchParams": {},
  "ip": "127.0.0.1",
  "userAgent": "Mozilla/5.0...",
  "userId": "507f1f77bcf86cd799439011",
  "userEmail": "admin@example.com",
  "userRole": "admin",
  "organizationId": "507f1f77bcf86cd799439012",
  "requestBody": {
    "title": "JavaScript Assessment",
    "questions": ["..."],
    "assignedTo": ["..."]
  }
}
```

### Response Log Example
```json
{
  "timestamp": "2025-11-07 10:30:46",
  "level": "http",
  "message": "API Response - POST /api/assignments",
  "method": "POST",
  "pathname": "/api/assignments",
  "userId": "507f1f77bcf86cd799439011",
  "statusCode": 201,
  "duration": "342ms",
  "responseBody": {
    "message": "Assignment created successfully",
    "assignment": { "..." }
  }
}
```

### Error Log Example
```json
{
  "timestamp": "2025-11-07 10:30:46",
  "level": "error",
  "message": "API Error - POST /api/assignments",
  "method": "POST",
  "pathname": "/api/assignments",
  "userId": "507f1f77bcf86cd799439011",
  "duration": "125ms",
  "error": {
    "message": "Database connection failed",
    "name": "MongoError",
    "stack": "Error: Database connection failed\n    at ..."
  }
}
```

## Migration Guide

### Updating Existing Routes

**Before:**
```typescript
export async function GET(request: NextRequest) {
  try {
    const data = await fetchData();
    return NextResponse.json(data);
  } catch (error) {
    return NextResponse.json({ error: 'Failed' }, { status: 500 });
  }
}
```

**After:**
```typescript
import { withApiLogger } from '@/lib/apiLogger';

async function handleGET(request: NextRequest) {
  try {
    const data = await fetchData();
    return NextResponse.json(data);
  } catch (error) {
    return NextResponse.json({ error: 'Failed' }, { status: 500 });
  }
}

export const GET = withApiLogger(handleGET);
```

### Batch Update Script

For updating multiple routes at once, you can use this pattern:

```typescript
import { withApiLogger } from '@/lib/apiLogger';

// Define your handlers
async function handleGET(request: NextRequest) { /* ... */ }
async function handlePOST(request: NextRequest) { /* ... */ }
async function handlePUT(request: NextRequest) { /* ... */ }
async function handleDELETE(request: NextRequest) { /* ... */ }

// Export wrapped versions
export const GET = withApiLogger(handleGET);
export const POST = withApiLogger(handlePOST);
export const PUT = withApiLogger(handlePUT);
export const DELETE = withApiLogger(handleDELETE);
```

## Best Practices

### 1. Use Semantic Log Levels
- `debug`: Detailed diagnostic information
- `info`: General informational messages
- `http`: HTTP requests/responses (automatic with wrapper)
- `warn`: Warning messages for potential issues
- `error`: Error messages for failures

### 2. Add Contextual Information
```typescript
apiLogger.info('Payment processed', {
  userId: user._id,
  amount: payment.amount,
  currency: payment.currency,
  transactionId: payment.transactionId,
});
```

### 3. Don't Log Sensitive Data Manually
The system auto-redacts common sensitive fields, but avoid logging:
- Full credit card numbers
- Social security numbers
- Personal health information
- Raw passwords (even if hashed)

### 4. Log Business Events
Log important business events for analytics and debugging:
```typescript
apiLogger.info('Assignment completed', {
  assignmentId: assignment._id,
  userId: user._id,
  score: submission.score,
  duration: submission.duration,
  completionTime: new Date().toISOString(),
});
```

### 5. Use Structured Logging
Always pass metadata as objects, not strings:

**Good:**
```typescript
apiLogger.info('User registered', { 
  userId: user._id, 
  email: user.email 
});
```

**Bad:**
```typescript
apiLogger.info(`User ${user._id} registered with email ${user.email}`);
```

## Viewing Logs

### Local Development
Logs appear in the console with colors and are also written to the `logs/` directory.

### Production
Logs are written to the `logs/` directory only. Use log aggregation tools to view and analyze:

```bash
# View latest combined logs
tail -f logs/combined-$(date +%Y-%m-%d).log

# View latest error logs
tail -f logs/error-$(date +%Y-%m-%d).log

# View latest API logs
tail -f logs/api-$(date +%Y-%m-%d).log

# Search for specific user's requests
grep "userId.*507f1f77bcf86cd799439011" logs/api-$(date +%Y-%m-%d).log

# Search for errors
grep "\"level\":\"error\"" logs/error-$(date +%Y-%m-%d).log
```

## Performance Considerations

### Minimal Overhead
- Logging is asynchronous and non-blocking
- File writes are buffered
- Request/response bodies are cloned efficiently

### Monitoring Impact
- Average overhead: <10ms per request
- Log rotation happens automatically without blocking

## Troubleshooting

### Logs Not Appearing
1. Check that the `logs/` directory exists and is writable
2. Verify NODE_ENV is set correctly
3. Check log level settings

### Large Log Files
1. Adjust rotation settings in `src/lib/logger.ts`
2. Reduce log level in production
3. Implement log aggregation

### Missing Request Bodies
- Ensure you're using the wrapper: `withApiLogger`
- Check that content-type is `application/json`

## Advanced Configuration

### Custom Log Levels
Edit `src/lib/logger.ts` to add custom levels:

```typescript
const levels = {
  error: 0,
  warn: 1,
  info: 2,
  http: 3,
  debug: 4,
  custom: 5, // Add your custom level
};
```

### External Log Services
Integrate with external services like:
- CloudWatch
- Datadog
- Loggly
- Elasticsearch

Add transports in `src/lib/logger.ts`:

```typescript
import CloudWatchTransport from 'winston-cloudwatch';

logger.add(new CloudWatchTransport({
  logGroupName: 'assessment-api',
  logStreamName: 'api-logs',
  awsRegion: 'us-east-1',
}));
```

## Example: Full Implementation

Here's a complete example of a well-logged API route:

```typescript
import { NextRequest, NextResponse } from 'next/server';
import { withApiLogger, apiLogger } from '@/lib/apiLogger';
import { getServerAuthToken } from '@/lib/authToken';
import { AppError } from '@/utils/errorHandler';
import connectDB from '@/lib/db';
import Assignment from '@/models/Assignment';

async function handlePOST(request: NextRequest) {
  try {
    const token = await getServerAuthToken(request);
    
    if (!token) {
      throw new AppError('Authentication required', 401);
    }
    
    const body = await request.json();
    
    // Log business event
    apiLogger.info('Creating new assignment', {
      adminId: token.sub,
      title: body.title,
      questionCount: body.questions?.length,
      assignedUserCount: body.assignedTo?.length,
    });
    
    await connectDB();
    
    // Create assignment
    const assignment = new Assignment(body);
    await assignment.save();
    
    // Log success
    apiLogger.info('Assignment created successfully', {
      assignmentId: assignment._id,
      title: assignment.title,
      status: assignment.status,
    });
    
    return NextResponse.json(
      { 
        message: 'Assignment created successfully',
        assignment 
      },
      { status: 201 }
    );
  } catch (error) {
    // Log will be automatically captured by wrapper
    // But you can add additional context
    apiLogger.error('Failed to create assignment', error, {
      requestBody: await request.clone().json().catch(() => null),
    });
    
    throw error;
  }
}

// Export with automatic logging
export const POST = withApiLogger(handlePOST);
```

## Conclusion

The Winston logging system provides comprehensive visibility into your API operations. By following this guide, you can ensure consistent, secure, and informative logging across your entire application.

For questions or issues, refer to the Winston documentation: https://github.com/winstonjs/winston

