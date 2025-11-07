# Script to Add Logging to API Routes

This document shows you how to systematically add logging to all your API routes.

## Pattern for Each Route File

### 1. Single Method Route

**Before:**
```typescript
import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  // your code
  return NextResponse.json({ data });
}
```

**After:**
```typescript
import { NextRequest, NextResponse } from 'next/server';
import { withApiLogger } from '@/lib/apiLogger';

async function handleGET(request: NextRequest) {
  // your code
  return NextResponse.json({ data });
}

export const GET = withApiLogger(handleGET);
```

### 2. Multiple Methods Route

**Before:**
```typescript
import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  // your code
  return NextResponse.json({ data });
}

export async function POST(request: NextRequest) {
  // your code
  return NextResponse.json({ result });
}

export async function PUT(request: NextRequest) {
  // your code
  return NextResponse.json({ updated });
}

export async function DELETE(request: NextRequest) {
  // your code
  return NextResponse.json({ success: true });
}
```

**After:**
```typescript
import { NextRequest, NextResponse } from 'next/server';
import { withApiLogger } from '@/lib/apiLogger';

async function handleGET(request: NextRequest) {
  // your code
  return NextResponse.json({ data });
}

async function handlePOST(request: NextRequest) {
  // your code
  return NextResponse.json({ result });
}

async function handlePUT(request: NextRequest) {
  // your code
  return NextResponse.json({ updated });
}

async function handleDELETE(request: NextRequest) {
  // your code
  return NextResponse.json({ success: true });
}

export const GET = withApiLogger(handleGET);
export const POST = withApiLogger(handlePOST);
export const PUT = withApiLogger(handlePUT);
export const DELETE = withApiLogger(handleDELETE);
```

### 3. With Business Event Logging

**After:**
```typescript
import { NextRequest, NextResponse } from 'next/server';
import { withApiLogger, apiLogger } from '@/lib/apiLogger';

async function handlePOST(request: NextRequest) {
  const body = await request.json();
  
  // Log important business events
  apiLogger.info('Starting operation', {
    operationType: 'create_user',
    email: body.email,
  });
  
  // your code
  const result = await createUser(body);
  
  apiLogger.info('Operation completed', {
    operationType: 'create_user',
    userId: result._id,
  });
  
  return NextResponse.json({ result });
}

export const POST = withApiLogger(handlePOST);
```

## Step-by-Step Process

### For Each API Route File:

1. **Open the file** (e.g., `src/app/api/users/route.ts`)

2. **Add import at the top:**
```typescript
import { withApiLogger, apiLogger } from '@/lib/apiLogger';
```

3. **Find all exported functions:**
   - Look for `export async function GET`
   - Look for `export async function POST`
   - Look for `export async function PUT`
   - Look for `export async function DELETE`
   - Look for `export async function PATCH`

4. **For each exported function:**
   - Remove the `export` keyword
   - Rename to `handleMETHOD` (e.g., `GET` → `handleGET`)

5. **At the end of the file, add exports:**
```typescript
export const GET = withApiLogger(handleGET);
export const POST = withApiLogger(handlePOST);
// etc.
```

6. **Optionally add business event logging:**
   - Use `apiLogger.info()` for successful operations
   - Use `apiLogger.warn()` for warnings
   - Use `apiLogger.error()` for errors (with context)
   - Use `apiLogger.debug()` for debug information

7. **Save and test:**
```bash
# Test the endpoint
curl http://localhost:3000/api/your-endpoint

# Check logs
tail -f logs/api-$(date +%Y-%m-%d).log
```

## Recommended Order

Update routes in this order for best results:

### Phase 1: Critical Routes (High Priority)
1. ✅ `/api/health` - DONE
2. `/api/auth/*` - Authentication routes
3. ✅ `/api/assignments` - DONE
4. `/api/submissions/*` - Submission routes
5. `/api/grade` - Grading route

### Phase 2: Admin Routes (Medium Priority)
6. `/api/admin/questions/*` - Question management
7. `/api/admin/submissions/*` - Admin submission management
8. `/api/admin/prompts/*` - Prompt management
9. `/api/superadmin/*` - Superadmin routes

### Phase 3: User Routes (Medium Priority)
10. `/api/assignments/*` - Assignment operations
11. `/api/attempts/*` - Attempt tracking
12. `/api/questions/*` - Question access
13. `/api/users/*` - User management
14. `/api/profile` - Profile management

### Phase 4: Supporting Routes (Lower Priority)
15. `/api/notifications/*` - Notifications
16. `/api/candidates/*` - Candidate management
17. `/api/organizations` - Organization management
18. `/api/hr/*` - HR routes
19. `/api/judge0/*` - Judge0 integration
20. `/api/openai/*` - OpenAI integration

### Phase 5: Development Routes (Lowest Priority)
21. `/api/dev/*` - Development endpoints

## Testing After Implementation

### 1. Test a Single Route
```bash
# Make a request
curl -X GET http://localhost:3000/api/health

# Check the logs
tail -f logs/api-$(date +%Y-%m-%d).log
```

### 2. Test Authentication Flow
```bash
# Make an authenticated request
curl -X POST http://localhost:3000/api/assignments \
  -H "Content-Type: application/json" \
  -H "Cookie: next-auth.session-token=YOUR_TOKEN" \
  -d '{"title":"Test"}'

# Check logs show user info
grep "userId" logs/api-$(date +%Y-%m-%d).log
```

### 3. Test Error Logging
```bash
# Trigger an error (e.g., invalid data)
curl -X POST http://localhost:3000/api/assignments \
  -H "Content-Type: application/json" \
  -d '{}'

# Check error logs
tail -f logs/error-$(date +%Y-%m-%d).log
```

### 4. Test Performance
```bash
# Make multiple requests
for i in {1..10}; do
  curl http://localhost:3000/api/health
done

# Check duration metrics
grep "duration" logs/api-$(date +%Y-%m-%d).log
```

## Common Issues & Solutions

### Issue: TypeScript error "Cannot find module '@/lib/apiLogger'"
**Solution:** Make sure you've created the file at the correct path and restart TypeScript server

### Issue: Logs not appearing
**Solution:** 
1. Check console for errors
2. Verify `logs/` directory exists
3. Check file permissions

### Issue: "Too many logs" or performance issues
**Solution:** 
1. Don't add logging inside loops
2. Use appropriate log levels (debug in dev, info in prod)
3. Consider filtering out health check logs

### Issue: Request body not logged
**Solution:** 
1. Ensure you're using `withApiLogger` wrapper
2. Verify content-type is `application/json`
3. Check that body isn't empty

## Advanced: Bulk Update Script

If you want to automate this, you could create a simple Node.js script:

```javascript
// scripts/add-logging.js
const fs = require('fs');
const path = require('path');

function updateRouteFile(filePath) {
  let content = fs.readFileSync(filePath, 'utf-8');
  
  // Add import if not present
  if (!content.includes('withApiLogger')) {
    const importStatement = "import { withApiLogger } from '@/lib/apiLogger';\n";
    content = content.replace(
      /import .* from 'next\/server';?/,
      (match) => match + '\n' + importStatement
    );
  }
  
  // Convert exports to wrapped versions
  const methods = ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'];
  methods.forEach(method => {
    const exportPattern = new RegExp(`export async function ${method}\\(`, 'g');
    if (exportPattern.test(content)) {
      // Rename function
      content = content.replace(
        exportPattern,
        `async function handle${method}(`
      );
      // Add export at the end
      if (!content.includes(`export const ${method} = withApiLogger`)) {
        content += `\nexport const ${method} = withApiLogger(handle${method});\n`;
      }
    }
  });
  
  fs.writeFileSync(filePath, content);
  console.log(`Updated: ${filePath}`);
}

// Usage:
// node scripts/add-logging.js src/app/api/users/route.ts
```

**Note:** The above script is a basic example. Always review changes manually before committing.

## Verification Checklist

After updating all routes, verify:

- [ ] All route files import `withApiLogger`
- [ ] All HTTP method handlers are wrapped
- [ ] No TypeScript errors
- [ ] Logs appear in console (development)
- [ ] Logs appear in files
- [ ] Sensitive data is redacted
- [ ] Performance is acceptable
- [ ] Error logging works correctly
- [ ] User context is captured when authenticated

## Completion

Once all routes are updated, you'll have:
- Complete visibility into all API requests/responses
- Automatic error logging with context
- Performance metrics for every endpoint
- Security through sensitive data redaction
- Audit trail for compliance
- Debugging data for troubleshooting

## Maintenance

- Review logs weekly for patterns
- Monitor log file sizes
- Adjust retention as needed
- Update logging for new routes
- Consider log aggregation for production

