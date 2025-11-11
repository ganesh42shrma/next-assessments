## API Flow Documentation: Code Execution via Judge0

### 1. User-Initiated Run (`CodeQuestion.tsx`)
- Component: `src/components/questions/CodeQuestion.tsx`
- Trigger: User clicks `Run Code`
- Request: `POST /api/judge0/run`
  - Headers: `Content-Type: application/json`
  - Body fields:
    - `sourceCode`: Candidate code from editor
    - `language`: Selected language key (e.g., `python`)
    - `stdin`: Visible test case input (string, optional)
    - `expectedOutput`: Visible test case expected output (string, optional)
    - `functionName`: Optional entry function override (admin tester only)

### 2. API Handler (`src/app/api/judge0/run/route.ts`)
- Auth: Requires valid session token (`getServerAuthToken`)
- Validation: Ensures `sourceCode` and `language` are present
- Pre-processing:
  1. Calls `wrapCodeForExecution` (Judge0 harness) to inject runtime harness and normalize stdin.
  2. Resolves Judge0 language id via `getLanguageId`.
- Execution:
  - Logs request metadata with `apiLogger`
  - Calls `submitCodeAndWait` with wrapped code, language id, stdin, expected output
- Response:
  - Success: Returns Judge0 result JSON
  - Failure: Uses `handleError` to map to `{ error: string }` with status code

### Sample Request / Response
```
POST /api/judge0/run
Content-Type: application/json

{
  "sourceCode": "class Solution:\n    def twoSum(self, nums, target):\n        lookup = {}\n        for i, n in enumerate(nums):\n            if target - n in lookup:\n                return [lookup[target - n], i]\n            lookup[n] = i\n        return []",
  "language": "python",
  "stdin": "[2,7,11,15], 9",
  "expectedOutput": "[0,1]"
}
```

Successful response:
```json
{
  "status": { "id": 3, "description": "Accepted" },
  "stdout": "[0, 1]\n",
  "stderr": null,
  "compile_output": null,
  "time": "0.081",
  "memory": "12360"
}
```

### 3. Judge0 Client (`src/lib/judge0Client.ts`)
- Client: Axios instance with `JUDGE0_API_BASE_URL` and API key headers
- Submission Flow (`submitCodeAndWait` ➝ `executeWithJudge0Cloud`)
  1. Builds Judge0 payload: `{ source_code, language_id, stdin?, expected_output?, cpu_time_limit, memory_limit }`
  2. Sends `POST /submissions?wait=true&base64_encoded=false`
  3. Handles synchronous response; rejects token-based async flow
  4. Maps Judge0 response → internal `Judge0Result` (status, stdout, stderr, compile_output, time, memory)
  5. Error Handling:
     - Auth (401), rate limiting (429), forbidden (403) → `AppError`
     - Network errors → returns synthetic runtime error result
     - Other errors → rethrows as `AppError`

### 4. Response Consumption
- Candidate UI (`CodeQuestion.tsx`):
  - Compares `stdout` vs expected output (visible tests)
  - Displays stderr/compile_output, execution time
- Admin tester page (`src/app/admin/questions/[id]/test/page.tsx`):
  - Similar flow with `functionName` support
- Grading pipeline (`gradeCodeQuestion` in `src/lib/grading/code.ts`):
  - Wraps code per test case (hidden+visible)
  - Aggregates pass/fail, builds judge0Result stored in submission

### 5. Error Scenarios & Responses
- Missing auth token → `401` with `{ error: 'Authentication required' }`
- Missing parameters → `400` with message from validation
- Unsupported language → `400` from `getLanguageId`
- Judge0 auth/rate limit issues → propagated status (401/429/403)
- Network failures → `200` with Judge0-style runtime error payload
- Unexpected failures → `500` with `{ error: 'Failed to execute code' }`

| Scenario | Status | Body |
| --- | --- | --- |
| Missing session | 401 | `{ "error": "Authentication required" }` |
| Invalid input | 400 | `{ "error": "Source code and language are required" }` |
| Unsupported language | 400 | `{ "error": "Unsupported language: <value>" }` |
| Judge0 auth error | 401 | `{ "error": "Judge0 API authentication failed..." }` |
| Judge0 rate limit | 429 | `{ "error": "Judge0 API rate limit exceeded..." }` |
| Judge0 forbidden | 403 | `{ "error": "Judge0 API access forbidden..." }` |
| Network failure | 200 | Judge0-style runtime error payload with stderr message |
| Unknown failure | 500 | `{ "error": "Failed to execute code" }` |

### 6. Manual Test Checklist
- Verify authenticated request from candidate UI hits endpoint (monitor network tab / logs).
- Exercise sample payload using `curl` or REST client with valid bearer token.
- Temporarily blank `JUDGE0_API_KEY` to confirm 500 error (in non-production env).
- Simulate rate limiting by setting up mock Judge0 response (e.g., via proxy) returning 429.

### 6. Observability
- Logs via `apiLogger` for request lifecycle
- Judge0 client logs request metadata, comparison mismatches, harness detection
- Grading service logs per-question execution metrics and Judge0 outcomes

