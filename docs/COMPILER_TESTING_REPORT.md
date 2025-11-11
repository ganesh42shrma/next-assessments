## Compiler Testing Report

### Environment & Prerequisites
- Ensure `JUDGE0_API_KEY` (or `JUDGE0_RAPIDAPI_KEY`) is configured.
- Optional overrides: `JUDGE0_API_BASE_URL`, `JUDGE0_RAPIDAPI_HOST`.
- Execution uses synchronous Judge0 Cloud API (`wait=true`).

### Test 1 – API Flow Verification
- **Entry Point**: `CodeQuestion.tsx` → `POST /api/judge0/run`.
- **Harness**: `wrapCodeForExecution` injects language-specific harness, normalizes stdin.
- **Judge0**: `submitCodeAndWait` posts to `/submissions`; returns `Judge0Result`.
- **Observations**:
  - Authentication failure returns `{ error: 'Authentication required' }` (401).
  - Successful response contains status, stdout, stderr, compile_output, time, memory.
  - Network errors produce synthetic runtime error with stderr message.

### Test 2 – Judge0 Integration
- **Client**: `src/lib/judge0Client.ts`.
- **Configuration validation**:
  - Missing API key triggers `AppError('JUDGE0_API_KEY is not configured')`.
  - RapidAPI support toggled via `JUDGE0_RAPIDAPI_KEY`.
- **Request Payload**:
  ```json
  {
    "source_code": "<wrapped code>",
    "language_id": 71,
    "cpu_time_limit": 5,
    "memory_limit": 128000,
    "stdin": "",
    "expected_output": "[]"
  }
  ```
- **Error Handling**:
  - 401/403/429 mapped to explicit `AppError` messages.
  - Network/DNS issues return runtime-error-shaped result.
  - Unexpected payload with `token` (async response) currently unhandled → throws `AppError`.
- **Logging**:
  - Request metadata logged (languageId, code length, previews).
  - Output comparison mismatches logged for observability.

### Test 3 – Harness Pattern Coverage
- **Function**: `wrapCodeForExecution` + language harness modules.
- **Patterns Covered**: `nums_target`, `array_only`, `two_params`, `string_param`, `tree`, `graph`, `oop`, `raw`.
- **Key Assertions**:
  - Detection logs record identified input kind and previews.
  - Harness injects helper utilities (ListNode, TreeNode, graph builders) per language.
  - For `two_params`, JS/Py harness auto-convert numeric arrays to linked lists for LeetCode-style problems.
  - When stdin empty, harness skipped to avoid redundant wrapping.
- **Gaps**:
  - Async Judge0 responses not handled (same as integration test).
  - Function detection heuristics may need override for unconventional naming (mitigated by `functionName` parameter in admin tester).

### Test 4 – Test Case Execution & Scoring
- **Source**: `gradeCodeQuestion` (`src/lib/grading/code.ts`).
- **Discovery**:
  - Uses per-language `question.codeConfigs[].testCases`.
  - Falls back to `question.answerKey` (or language-specific key) when no explicit cases.
- **Execution**:
  - Each test case wraps code via `wrapCodeForExecution` and posts to Judge0.
  - Hidden and public cases both executed during grading; candidate UI filters visible cases only.
- **Scoring**:
  - `getSubmissionScore` returns 1 on exact stdout match (trimmed) or 0 otherwise.
  - Aggregate score = `(passed / total) * question.maxScore`, rounded.
  - Summary `judge0Result` stores last result details plus aggregate pass counts.
- **Resilience**:
  - Exceptions per test push `pass: false` with stderr `'Test execution failed'`.
  - Extensive logging for failure previews and case metadata.

### Test 5 – Grading Flow
- **Submission Endpoint**: `POST /api/submissions/[id]/submit`.
  - Validates auth, assignment state, marks submission as submitted, queues grading via fire-and-forget async call.
- **Grading Service**: `gradeSubmission` (`src/lib/gradingService.ts`).
  - Loads submission + questions, logs weighting breakdown, iterates responses.
  - Dispatches per-type grading (`gradeCodeQuestion`, `gradeMCQ`, `gradeTextQuestion`, etc.).
  - Persists `score`, `judge0Result`, `aiFeedback`, `aiInterviewResult` as appropriate.
  - Records prompts used for AI-evaluated questions.
  - Aggregates totals, generates overall feedback, saves submission, verifies persisted scores.
- **Observation**:
  - Code questions leverage Judge0 results recorded earlier tests.
  - Errors during grading logged and do not halt processing of other responses.
  - Background execution means clients receive `202` while grading completes asynchronously.

### Pending Tests


