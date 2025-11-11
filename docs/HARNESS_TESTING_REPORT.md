## Harness Testing Report

### Overview
`wrapCodeForExecution` (in `src/lib/judge0Client.ts`) determines input patterns, selects function candidates, and appends language-specific harness code from `src/lib/harness/`.

### Detection Matrix
- **Patterns**:
  - `nums_target`: Array plus trailing `target` integer.
  - `array_only`: JSON array of numbers/strings.
  - `two_params`: Parsed as JSON array with two elements or dual-array heuristic.
  - `string_param`: Single JSON string.
  - `tree`: JSON object with `tree` array (level-order).
  - `graph`: JSON with `graph`, `edges`, or `adj`.
  - `oop`: Objects specifying `className`, ctor args, method invocation.
  - `raw`: Fallback if no pattern detected.
- **Logging**: Harness detection logs previews for observability (`[Judge0][Wrap] ...`).

### Function Detection Process
1. Extracts candidate names from source (`class Solution` methods, standalone functions) with regex.
2. Prioritizes expected arity based on detected input pattern.
3. Allows admin override through `functionName` in request body.
4. Fallback name defaults to `solve` if nothing matches.

### Language Harness Coverage
| Language | Harness file | Key features |
| --- | --- | --- |
| JavaScript | `harness/javascript.ts` | ListNode helpers, multiple candidate invocation, tree/graph builders |
| Python | `harness/python.ts` | Typing import check, ListNode conversion fallback, JSON serialization |
| Java | `harness/java.ts` | Main class wrapper, JSON output, helper builders |
| C++ | `harness/cpp.ts` | STL wrappers, tree graph support |
| C | `harness/c.ts` | Manual struct helpers, print via stdio |
| Go | `harness/go.ts` | Struct builders, JSON marshaling |

### Output Normalization
- Harnesses print JSON-serialized results (`console.log(JSON.stringify(...))`, `System.out.println`, etc.).
- Linked list outputs converted to arrays via helper utilities.
- Tree outputs flattened to level-order arrays with trailing null trimming.
- Go, C, C++ harnesses allocate buffers sized to 10k elements to prevent overflow.

### Test Scenarios (Manual / Static Review)
1. **nums_target**:
   - Input: `"[2,7,11,15], 9"` or `{"nums":[...],"target":9}`.
   - Expected: Harness invokes candidate with `(nums, target)`; outputs JSON array.
2. **array_only**:
   - Input: `"[\"flower\",\"flow\",\"flight\"]"`.
   - Expected: Harness calls candidate with list; handles both strings and numbers.
3. **two_params**:
   - Input: `[[1,2,3],[4,5,6]]`.
   - JS/Py harness fallback converts lists to linked lists when candidate expects ListNode.
4. **string_param**:
   - Input: `"\"babad\""`.
   - Straight call with string argument.
5. **tree**:
   - Input: `{"tree":[1,2,3,null,4]}`.
   - Harness builds binary tree, ensures output normalized to array.
6. **graph**:
   - Input: `{"n":4,"edges":[[0,1],[1,2]]}`.
   - Harness constructs adjacency list.
7. **oop**:
   - Input: `{"className":"LRUCache","ctorArgs":[2],"method":"put","args":[[1,1]]}`.
   - Harness instantiates class, invokes method sequence (language-specific support).
8. **raw**:
   - No stdin; harness skipped (`processedStdin` returns original).

### Edge Case Findings
- `wrapCodeForExecution` returns unmodified code if stdin empty; rely on tests with `expectedOutput`.
- Asynchronous Judge0 responses (token) not supported; documented in integration test.
- Function detection heuristics may mis-identify functions in heavily commented code; manual override via `functionName`.
- Input parsing falls back silently if JSON parse fails; harness defaults to `raw`.
- Java harness assumes class named `Solution`; import/ package statements not auto-managed.
- C harness expects manual stdout flush; ensure candidate solutions print via provided `printResult` helper.

### Recommended Manual Validation Steps
1. Populate sample question with public test cases covering each pattern.
2. For each language harness, run `/api/judge0/run` with representative inputs and verify stdout formatting.
3. Inject malformed stdin to confirm fallback to `raw` does not produce runtime crash.

