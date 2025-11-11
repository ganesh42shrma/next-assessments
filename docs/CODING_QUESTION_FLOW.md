## Coding Question Flow

### High-Level Sequence
```
Candidate UI ──Run Code──▶ /api/judge0/run ─┐
                                            │ wrapCodeForExecution → Judge0 Cloud
                                            └─◀── Judge0Result ─── CodeQuestion UI

Candidate UI ──Auto-save/Submit──▶ Submission API ──queues──▶ Grading Service
Grading Service ──Judge0 (per test)──▶ Judge0 Cloud ──results──▶ Submission record
HR/User dashboards ◀── Results & Feedback ── Submission storage
```

### 1. Candidate Experience (`CodeQuestion.tsx`)
1. Question renders with language tabs sourced from `question.codeConfigs`.
2. Editor state stored per language, serialized as `{ language, code }`.
3. `Run Code` button:
   - Filters visible test cases, POSTs each to `/api/judge0/run`.
   - Updates UI with pass/fail, stdout, stderr, execution time.
4. Auto-save / final submission sends answer payload as JSON string via assessment submission flow.

### 2. Immediate Code Execution (`/api/judge0/run`)
- Auth guard ensures session.
- Harness detection wraps code + preprocesses stdin.
- Judge0 request executed synchronously (`wait=true`).
- Response forwarded to client for inline feedback.

### 3. Submission (`/api/submissions/[id]/submit`)
- Validates ownership, assignment state, deadline.
- Marks submission as complete, logs question weights.
- Returns `202 Accepted` while grading runs asynchronously.

### 4. Grading Pipeline (`gradeSubmission`)
- Retrieves submission & questions, iterates responses.
- For code questions:
  1. Parses stored answer JSON → language + code.
  2. Loads relevant test cases (hidden + visible).
  3. Executes each via `gradeCodeQuestion`, capturing Judge0 results.
  4. Aggregates score, stores `judge0Result`, attaches AI feedback.
- Non-code question types graded via respective evaluators.
- Generates overall feedback summary (strengths, weaknesses, recommendations).

### 5. Persistence & Results
- Submission document updated with per-question scores, Judge0 artifacts, AI feedback, totals.
- HR dashboards (`(hr)/submissions`) display Judge0 status, stdout/stderr, pass counts.
- Candidate results page shows judge0 summaries, AI insights where applicable.

### 6. Supporting Systems
- **Harness modules**: Ensure consistent main entry per language and input shape.
- **Logging**: `apiLogger` and `logger` provide traceability for execution, grading, and errors.
- **PDF Generator**: Includes Judge0 results in exported reports for audit trail.

