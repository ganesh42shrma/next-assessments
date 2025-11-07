# Winston Logging - Quick Start Guide

## TL;DR

Add this to any API route to enable automatic logging:

```typescript
import { withApiLogger } from '@/lib/apiLogger';

async function handleGET(request: NextRequest) {
  // Your existing code here
  return NextResponse.json({ data: 'something' });
}

export const GET = withApiLogger(handleGET);
```

## What Gets Logged Automatically

✅ **Request Information**
- HTTP method (GET, POST, PUT, DELETE)
- Full URL and pathname
- Query parameters
- IP address
- User agent
- User info (if authenticated): ID, email, role, organization

✅ **Request Payload**
- Request body (sensitive fields auto-redacted)

✅ **Response Information**
- Status code
- Response body (sensitive fields auto-redacted)
- Request duration in milliseconds

✅ **Error Information**
- Error message and stack trace
- Request context when error occurred

## 5-Minute Setup

### Step 1: Import the Logger

```typescript
import { withApiLogger, apiLogger } from '@/lib/apiLogger';
```

### Step 2: Wrap Your Handler

**Before:**
```typescript
export async function GET(request: NextRequest) {
  // your code
}
```

**After:**
```typescript
async function handleGET(request: NextRequest) {
  // your code
}

export const GET = withApiLogger(handleGET);
```

### Step 3: Add Business Event Logging (Optional)

```typescript
async function handlePOST(request: NextRequest) {
  const body = await request.json();
  
  // Log important events
  apiLogger.info('User registration started', { 
    email: body.email 
  });
  
  const user = await createUser(body);
  
  apiLogger.info('User registration completed', { 
    userId: user._id 
  });
  
  return NextResponse.json({ user });
}

export const POST = withApiLogger(handlePOST);
```

## Log Files Location

All logs are stored in the `logs/` directory:

- `combined-YYYY-MM-DD.log` - All logs
- `api-YYYY-MM-DD.log` - API requests/responses
- `error-YYYY-MM-DD.log` - Errors only
- `exceptions-YYYY-MM-DD.log` - Uncaught exceptions
- `rejections-YYYY-MM-DD.log` - Unhandled promise rejections

## Viewing Logs

### Development
Logs appear in your console with colors + written to files

### Production
```bash
# Follow API logs in real-time
tail -f logs/api-$(date +%Y-%m-%d).log

# Follow error logs
tail -f logs/error-$(date +%Y-%m-%d).log

# Search for a specific user
grep "userId.*YOUR_USER_ID" logs/api-*.log

# Search for errors
grep "error" logs/combined-*.log
```

## Common Patterns

### Pattern 1: Simple Route with Auto-Logging
```typescript
import { withApiLogger } from '@/lib/apiLogger';

async function handleGET(request: NextRequest) {
  const data = await fetchData();
  return NextResponse.json({ data });
}

export const GET = withApiLogger(handleGET);
```

### Pattern 2: With Business Event Logging
```typescript
import { withApiLogger, apiLogger } from '@/lib/apiLogger';

async function handlePOST(request: NextRequest) {
  const body = await request.json();
  
  apiLogger.info('Creating assignment', {
    title: body.title,
    questionCount: body.questions.length,
  });
  
  const assignment = await createAssignment(body);
  
  apiLogger.info('Assignment created', {
    assignmentId: assignment._id,
  });
  
  return NextResponse.json({ assignment });
}

export const POST = withApiLogger(handlePOST);
```

### Pattern 3: Multiple HTTP Methods
```typescript
import { withApiLogger } from '@/lib/apiLogger';

async function handleGET(request: NextRequest) { /* ... */ }
async function handlePOST(request: NextRequest) { /* ... */ }
async function handlePUT(request: NextRequest) { /* ... */ }
async function handleDELETE(request: NextRequest) { /* ... */ }

export const GET = withApiLogger(handleGET);
export const POST = withApiLogger(handlePOST);
export const PUT = withApiLogger(handlePUT);
export const DELETE = withApiLogger(handleDELETE);
```

## Manual Logging Functions

```typescript
// Info level
apiLogger.info('Something happened', { data: 'value' });

// Warning level
apiLogger.warn('Something concerning', { data: 'value' });

// Error level
apiLogger.error('Something failed', error, { context: 'value' });

// Debug level
apiLogger.debug('Debug info', { data: 'value' });
```

## Automatic Features

### ✅ Sensitive Data Redaction
These fields are automatically redacted:
- password
- token
- apiKey
- secret
- authorization
- cookie

### ✅ Log Rotation
- Files rotate daily
- Old logs auto-deleted after retention period
- Max file size: 20MB

### ✅ Performance
- Async/non-blocking logging
- Average overhead: <10ms per request

## Need More Details?

See the full guide: [`WINSTON_LOGGING_GUIDE.md`](./WINSTON_LOGGING_GUIDE.md)

## Troubleshooting

**Logs not appearing?**
1. Check that `logs/` directory exists
2. Verify file permissions
3. Check console for Winston initialization errors

**TypeScript errors?**
1. Make sure `winston` and `winston-daily-rotate-file` are installed
2. Restart your TypeScript server

**Performance issues?**
1. Reduce log level in production (edit `src/lib/logger.ts`)
2. Implement log aggregation for high-traffic apps

