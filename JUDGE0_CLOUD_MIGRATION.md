# Migration to Judge0 Cloud API - Requirements & Implementation Plan

## 📋 What You'll Need to Provide

### **1. Judge0 Cloud API Credentials**
Based on Judge0 Cloud API documentation, you'll need:

- **API Key**: Your Judge0 Cloud API key (from your account dashboard)
- **API Host/Base URL**: Typically `https://api.judge0.com` or similar (check your Judge0 dashboard)
- **API Endpoint Path**: Usually `/submissions` for creating submissions

**Common Judge0 Cloud API Configuration:**
```env
JUDGE0_API_KEY=your_api_key_here
JUDGE0_API_HOST=https://api.judge0.com  # or check your dashboard
JUDGE0_API_BASE_URL=https://api.judge0.com  # base URL for API calls
```

**Note**: Some Judge0 Cloud providers use different base URLs. Please check:
- Your Judge0 Cloud dashboard for the exact base URL
- Whether authentication uses `X-RapidAPI-Key` header or `Authorization: Bearer <token>`
- Rate limits and pricing tiers

---

## 🔄 Key Differences: Current vs Judge0 Cloud API

### **Current Implementation (Self-Hosted)**
- ✅ Two endpoints: `/` (Pyodide for Python) and `/judge0-ce` (other languages)
- ✅ Synchronous execution (immediate response)
- ✅ Python has stdin support via `testCase` parameter
- ✅ Other languages have NO stdin support
- ✅ Custom response format

### **Judge0 Cloud API**
- ✅ Single endpoint: `/submissions`
- ✅ Can be synchronous (wait) or asynchronous (poll)
- ✅ **All languages support stdin** (major improvement!)
- ✅ Standard Judge0 response format
- ✅ Requires API key authentication
- ✅ May have rate limits

---

## 📝 Required Changes

### **1. Environment Variables**

**File**: `env.example` and `.env.local`

**Add:**
```env
# Judge0 Cloud API Configuration
JUDGE0_API_KEY=your_judge0_api_key_here
JUDGE0_API_HOST=https://api.judge0.com  # or your Judge0 Cloud provider URL
JUDGE0_API_BASE_URL=https://api.judge0.com  # base URL for submissions endpoint

# Optional: Use RapidAPI-hosted Judge0
# JUDGE0_RAPIDAPI_KEY=your_rapidapi_key  # if using RapidAPI
# JUDGE0_RAPIDAPI_HOST=judge0-ce.p.rapidapi.com  # if using RapidAPI
```

**Remove:**
```env
# Remove this line:
# COMPILER_SERVICE_URL=https://compiler.machinehack.com
```

---

### **2. Files to Modify**

#### **A. `src/lib/judge0Client.ts`** (MAJOR REFACTOR)

**Current Structure:**
- `executePythonWithPyodide()` - Calls `/` endpoint
- `executeWithJudge0CE()` - Calls `/judge0-ce` endpoint
- `submitCodeAndWait()` - Routes between Pyodide and Judge0-CE

**New Structure Needed:**
```typescript
// New unified function for Judge0 Cloud API
async function executeWithJudge0Cloud(
  sourceCode: string,
  languageId: number,
  stdin?: string,
  expectedOutput?: string,
  cpuTimeLimit?: number,
  memoryLimit?: number
): Promise<Judge0Result> {
  // POST to /submissions endpoint
  // Handle authentication with API key
  // Support both sync and async modes
  // Map Judge0 Cloud response to Judge0Result format
}
```

**Key Changes:**
1. Replace both `executePythonWithPyodide()` and `executeWithJudge0CE()` with single `executeWithJudge0Cloud()`
2. Update `submitCodeAndWait()` to use unified function
3. Add API key authentication headers
4. Support stdin for ALL languages (not just Python)
5. Update response mapping to match Judge0 Cloud format
6. Add support for synchronous execution (wait=true) or polling

**Example Request Format:**
```typescript
POST /submissions?base64_encoded=false&wait=true
Headers:
  Content-Type: application/json
  X-RapidAPI-Key: YOUR_API_KEY  // or Authorization: Bearer YOUR_API_KEY
Body:
{
  "source_code": "...",
  "language_id": 71,
  "stdin": "...",
  "expected_output": "...",
  "cpu_time_limit": 5,
  "memory_limit": 128000
}
```

**Example Response Format:**
```typescript
{
  "token": "...",
  "status": {
    "id": 3,  // 3 = Accepted
    "description": "Accepted"
  },
  "stdout": "...",
  "stderr": null,
  "compile_output": null,
  "time": "0.001",
  "memory": 1234
}
```

#### **B. `src/lib/gradingService.ts`**

**Changes:**
- Remove Python-specific stdin handling (line 238)
- All languages can now use stdin directly
- Update test case execution logic

**Current (line 237-238):**
```typescript
// Only pass stdin for Python - Judge0-CE doesn't support stdin
const stdinForExecution = language === 'python' ? processedStdin : undefined
```

**New:**
```typescript
// Judge0 Cloud API supports stdin for all languages
const stdinForExecution = processedStdin
```

#### **C. `src/lib/judge0Client.ts` - `wrapCodeForExecution()`**

**Changes:**
- Review stdin handling - may need to adjust since all languages support stdin now
- Consider whether wrapping is still needed for non-Python languages
- Could potentially simplify wrapping logic for non-Python languages

#### **D. `src/test/mocks/handlers.ts`**

**Changes:**
- Replace mock endpoints with Judge0 Cloud API mocks
- Update response format to match Judge0 Cloud API

**Current:**
```typescript
http.post('https://compiler.machinehack.com/', ...)
http.post('https://compiler.machinehack.com/judge0-ce', ...)
```

**New:**
```typescript
http.post('https://api.judge0.com/submissions', ...)
// or
http.post('https://judge0-ce.p.rapidapi.com/submissions', ...)
```

#### **E. Documentation Files**

**Files to Update:**
- `README.md` - Update compiler service section
- `COMPILATION_ASSESSMENT.md` - Update architecture docs
- `env.example` - Add Judge0 Cloud API variables

---

## 🔧 Implementation Details

### **Authentication Methods**

Judge0 Cloud API can use different authentication methods depending on provider:

**Option 1: RapidAPI (Common)**
```typescript
headers: {
  'X-RapidAPI-Key': process.env.JUDGE0_API_KEY,
  'X-RapidAPI-Host': process.env.JUDGE0_API_HOST || 'judge0-ce.p.rapidapi.com'
}
```

**Option 2: Direct API Key**
```typescript
headers: {
  'Authorization': `Bearer ${process.env.JUDGE0_API_KEY}`,
  // or
  'X-RapidAPI-Key': process.env.JUDGE0_API_KEY
}
```

**Option 3: Custom Headers**
```typescript
headers: {
  'Content-Type': 'application/json',
  'X-Auth-Token': process.env.JUDGE0_API_KEY  // check your dashboard
}
```

### **Execution Modes**

**Synchronous (Wait for Result):**
```typescript
POST /submissions?base64_encoded=false&wait=true
```
- Returns result immediately when execution completes
- Max wait time typically 30 seconds
- Simpler but may timeout for long-running code

**Asynchronous (Poll for Result):**
```typescript
POST /submissions?base64_encoded=false&wait=false
// Returns token immediately
// Then poll: GET /submissions/{token}
```
- More robust for long-running code
- Requires polling logic
- Better for production

### **Language IDs**

Judge0 Cloud API uses standard Judge0 language IDs (same as current):
- Already defined in `src/utils/constants.ts`
- Should work as-is: `JUDGE0_LANGUAGES.PYTHON = 71`, etc.

### **Status Codes**

Judge0 Cloud API uses standard Judge0 status codes:
- `1`: In Queue
- `2`: Processing
- `3`: Accepted ✅
- `4`: Wrong Answer
- `5`: Time Limit Exceeded
- `6`: Compilation Error
- `7`: Runtime Error (SIGSEGV)
- `8`: Runtime Error (SIGXFSZ)
- `9`: Runtime Error (SIGFPE)
- `10`: Runtime Error (SIGABRT)
- `11`: Runtime Error (NZEC)
- `12`: Runtime Error (Other)
- `13`: Internal Error
- `14`: Exec Format Error

---

## 📊 Migration Checklist

### **Phase 1: Setup & Configuration**
- [ ] Get Judge0 Cloud API credentials
- [ ] Add environment variables to `.env.local`
- [ ] Update `env.example` with new variables
- [ ] Verify API endpoint URLs and authentication method

### **Phase 2: Core Implementation**
- [ ] Refactor `src/lib/judge0Client.ts`:
  - [ ] Remove `executePythonWithPyodide()`
  - [ ] Remove `executeWithJudge0CE()`
  - [ ] Create `executeWithJudge0Cloud()`
  - [ ] Update `submitCodeAndWait()` to use unified function
  - [ ] Add API key authentication
  - [ ] Test synchronous execution mode
  - [ ] Consider async execution mode (optional)

### **Phase 3: Code Wrapping Updates**
- [ ] Review `wrapCodeForExecution()` logic
- [ ] Update stdin handling for all languages
- [ ] Test with various input patterns
- [ ] Verify function detection still works

### **Phase 4: Grading Service Updates**
- [ ] Remove Python-specific stdin checks in `gradeCode()`
- [ ] Update test case execution logic
- [ ] Test with all supported languages

### **Phase 5: Testing & Mocking**
- [ ] Update `src/test/mocks/handlers.ts` with Judge0 Cloud API mocks
- [ ] Test API endpoint `/api/judge0/run`
- [ ] Test code question component
- [ ] Test grading service
- [ ] Test with multiple languages

### **Phase 6: Documentation**
- [ ] Update `README.md`
- [ ] Update `COMPILATION_ASSESSMENT.md`
- [ ] Add migration notes if needed

---

## 🎯 Benefits of Migration

### **Advantages:**
1. ✅ **Unified API**: Single endpoint for all languages
2. ✅ **stdin Support**: All languages support stdin (not just Python)
3. ✅ **Better Reliability**: Cloud-hosted service with SLAs
4. ✅ **Standard Format**: Uses official Judge0 API format
5. ✅ **Scalability**: Handles rate limits and scaling automatically
6. ✅ **Simpler Code**: Remove dual-endpoint logic

### **Considerations:**
- ⚠️ **API Costs**: May have usage-based pricing
- ⚠️ **Rate Limits**: May have request limits per tier
- ⚠️ **Network Dependency**: Still external service dependency
- ⚠️ **Authentication**: Need to secure API keys properly

---

## 🔐 Security Considerations

1. **API Key Storage**:
   - Never commit API keys to git
   - Use environment variables only
   - Consider using secret management service for production

2. **Rate Limiting**:
   - Implement rate limiting on your side
   - Handle 429 (Too Many Requests) errors gracefully
   - Consider queuing requests if needed

3. **Error Handling**:
   - Handle API downtime gracefully
   - Implement retry logic with exponential backoff
   - Log errors for monitoring

---

## 📞 What to Provide

Please provide:

1. **API Key**: Your Judge0 Cloud API key
2. **Base URL**: The base URL for your Judge0 Cloud API (e.g., `https://api.judge0.com`)
3. **Authentication Method**: 
   - Is it `X-RapidAPI-Key` header?
   - Or `Authorization: Bearer <token>`?
   - Or another custom header?
4. **Endpoint Path**: Usually `/submissions` - confirm this
5. **Execution Mode Preference**: 
   - Synchronous (`wait=true`) - simpler, recommended for start
   - Asynchronous (`wait=false` + polling) - more robust
6. **Rate Limits**: What are your tier limits? (helps with error handling)

Once you provide these details, I can implement the migration!

