## Test Case Execution & Scoring

### Data Model
- **Question schema**: `question.codeConfigs[].testCases[]` (`src/models/Question.ts`)
  - `input`: Raw stdin string supplied to harness.
  - `expectedOutput`: Expected stdout string.
  - `isHidden`: Hidden (true) or visible (false/undefined) to candidates.
- **Fallback**: If no test cases present, `question.answerKey` (or language-specific entry) provides expected output for a single run.

### Execution Paths
1. **Candidate UI (`CodeQuestion.tsx`)**
   - Filters `testCases` to visible (`!isHidden`).
   - Iterates sequentially; each call posts to `/api/judge0/run`.
   - Determines pass/fail by comparing trimmed stdout with expected output.
   - Displays stderr/time information for user feedback.
2. **Admin Tester (`/admin/questions/[id]/test`)**
   - Runs all test cases (hidden + visible) with optional function override.
3. **Automated Grading (`gradeCodeQuestion`)**
   - Executes every test case for matching language configuration.
   - Wraps code per test case via `wrapCodeForExecution`.
   - Collects pass/fail details and aggregates into stored `judge0Result`.

### Scoring Logic
- `getSubmissionScore` returns binary result (1 or 0) based on trimmed stdout equality.
- Total question score: `(passedTests / totalTests) * maxScore`, rounded to nearest integer.
- `judge0Result` persisted with:
  - `status` summary (Accepted / Wrong Answer / Partial).
  - `stdout`, `stderr`, `compile_output`, `time`.
  - `passedTests`, `totalTests` for reporting.

### Hidden vs Visible Cases
- Visible cases aid candidates during practice; hidden cases evaluated only during grading.
- Hidden case failures still record `stderr` inside `judge0Result`, surfaced to HR dashboards.

### Error Handling
- Exceptions during an individual test push placeholder result (`pass: false`, `stderr: 'Test execution failed'`).
- Judge0 network failures produce runtime-error shaped responses; grading treats as failure.

### Manual Validation Checklist
- Confirm questions define both visible and hidden cases for meaningful scoring.
- Ensure `expectedOutput` strings match JSON formatting produced by harness (e.g., whitespace, quotes).
- For fallback mode, verify `question.answerKey` contains language-specific JSON when multi-language.
- Review stored `judge0Result` in submission records to confirm pass counts and timestamps.

