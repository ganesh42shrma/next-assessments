# Harness Layer Analysis & Requirements

## 📋 Executive Summary

**Current State:**
- ✅ **2 harness layers exist**: JavaScript and Python
- ❌ **9 languages lack harness layers**: Java, C++, C, C#, Go, Rust, Swift, PHP, Ruby

**Recommendation:**
- **YES, harness layers are needed** for all supported languages
- Currently have: **2/11 languages** (18%)
- Need to add: **9/11 languages** (82%)

---

## 🔍 Where Code & Questions Come From

### 1. **Code Sources**

#### **User Input** (`CodeQuestion.tsx`)
- Users type code directly in Monaco Editor
- Code is stored in submission responses as plain text or JSON
- Format: `{ language: "javascript", code: "..." }` or plain string (legacy)

#### **LeetCode Import** (`leetcodeConverter.ts`)
- Converts LeetCode problems to question format
- Extracts code snippets from LeetCode API
- Creates `codeConfigs` array with per-language starter code (`preCode`)
- Default languages: `['javascript', 'python']` (configurable)

#### **AI Generation** (`aiQuestionGenerator.ts`)
- Generates questions via Hugging Face API
- Can reference LeetCode examples for inspiration
- Creates original coding problems

#### **Manual Creation** (Admin UI)
- Admins create questions via form
- Can specify multiple languages with `codeConfigs`
- Each language config includes:
  - `preCode`: Starter code/template
  - `testCases`: Array of test cases with input/expectedOutput
  - `exampleInput`/`exampleOutput`: For UI display

### 2. **Question Structure**

**Location**: `src/models/Question.ts`, `src/types/question.ts`

```typescript
interface CodeLanguageConfig {
  language: string              // 'javascript', 'python', 'java', etc.
  preCode?: string              // Starter code template
  exampleInput?: string         // Example input for UI
  exampleOutput?: string        // Example output for UI
  testCases: CodeTestCase[]     // Array of test cases
}

interface CodeTestCase {
  input?: string                // Test input (can be JSON, plain text, etc.)
  expectedOutput?: string       // Expected output
  isHidden?: boolean             // Hidden vs visible test case
}
```

**Test Cases Format:**
- Can be JSON strings: `"[1,2,3]"`, `"[[1,2],[3,4]]"`
- Can be structured: `"nums = [1,2,3], target = 5"`
- Can be plain text: `"hello"`
- Can be complex structures: `{"tree": [1,2,3,null]}`

---

## 🎯 What Harness Layers Do

### **Purpose**
The harness layer wraps user code with execution code that:
1. **Detects function names** automatically (class methods or standalone functions)
2. **Parses stdin input** into structured data (arrays, trees, graphs, etc.)
3. **Calls the candidate function** with parsed inputs
4. **Formats output as JSON** for comparison with expected output
5. **Handles errors gracefully** with fallbacks

### **Input Pattern Detection**
The harness detects common coding challenge patterns:
- `nums_target`: Array + target value (e.g., `[1,2,3], 5`)
- `array_only`: Single array input (e.g., `["flower","flow","flight"]`)
- `string_param`: Single string parameter (e.g., `"babad"`)
- `two_params`: Two parameters (e.g., `[[1,2],[3,4]]`)
- `tree`: Binary tree structure (e.g., `{"tree": [1,2,3,null]}`)
- `graph`: Graph structure (e.g., `{"n": 5, "edges": [[0,1],[1,2]]}`)
- `oop`: Object-oriented patterns (e.g., `{"className": "Solution", "method": "twoSum"}`)
- `raw`: Default fallback

### **Function Detection**
Automatically detects function names by:
- Parsing class methods (e.g., `class Solution { twoSum() {...} }`)
- Parsing standalone functions (e.g., `function twoSum() {...}`)
- Matching function arity (parameter count) to expected input
- Supporting multiple candidate function names

### **Why Harness is Needed**
Even though Judge0 Cloud API now supports stdin for all languages, the harness is still essential because:

1. **Function Detection**: Users write functions, but code needs to be executed. The harness automatically finds and calls the right function.

2. **Structured Input Parsing**: stdin is a string, but challenges need structured data (arrays, objects, trees). The harness converts stdin to appropriate data structures.

3. **Output Formatting**: Output must be JSON-formatted for comparison. The harness wraps code to ensure JSON output.

4. **LeetCode Compatibility**: LeetCode-style problems expect function calls, not standalone scripts.

5. **Error Handling**: Handles cases where function name detection fails or code structure is non-standard.

---

## 📊 Current Harness Implementation

### **Existing Harness Layers**

#### **1. JavaScript** (`src/lib/harness/javascript.ts`)
- ✅ Supports all 8 input kinds
- ✅ Handles ListNode conversion (arrays ↔ linked lists)
- ✅ Supports TreeNode conversion (arrays ↔ trees)
- ✅ Handles graph structures
- ✅ Supports OOP patterns
- ✅ Function detection with arity matching

#### **2. Python** (`src/lib/harness/python.ts`)
- ✅ Supports all 8 input kinds
- ✅ Handles ListNode conversion
- ✅ Supports TreeNode conversion
- ✅ Handles graph structures
- ✅ Supports OOP patterns
- ✅ Function detection with arity matching
- ✅ Auto-adds typing imports if needed

### **Code Wrapping Logic** (`src/lib/judge0Client.ts:183-457`)

**Current Flow:**
```typescript
wrapCodeForExecution(sourceCode, language, stdin, selectedFunctionName)
  ↓
Detect input pattern (nums_target, array_only, etc.)
  ↓
Detect function names from code
  ↓
if (language === 'javascript') {
  → Use buildHarnessJS() → Wrap code → Return wrappedCode
}
else if (language === 'python') {
  → Use buildHarnessPy() → Wrap code → Return wrappedCode
}
else {
  → Return sourceCode as-is with stdin (NO HARNESS)
}
```

**Problem**: Other languages get NO harness wrapping, so:
- ❌ Function detection doesn't work
- ❌ Structured input parsing doesn't happen
- ❌ Output may not be JSON-formatted
- ❌ LeetCode-style problems won't work correctly

---

## 🚨 Missing Harness Layers

### **Languages Without Harness**

| Language | Language ID | Status | Priority |
|----------|-------------|--------|----------|
| **Java** | 62 | ❌ Missing | 🔴 High |
| **C++** | 54 | ❌ Missing | 🔴 High |
| **C** | 50 | ❌ Missing | 🟡 Medium |
| **C#** | 51 | ❌ Missing | 🔴 High |
| **Go** | 60 | ❌ Missing | 🟡 Medium |
| **Rust** | 73 | ❌ Missing | 🟡 Medium |
| **Swift** | 83 | ❌ Missing | 🟡 Medium |
| **PHP** | 68 | ❌ Missing | 🟢 Low |
| **Ruby** | 72 | ❌ Missing | 🟢 Low |

**Priority Rationale:**
- **High**: Commonly used in technical assessments (Java, C++, C#)
- **Medium**: Growing in popularity (C, Go, Rust, Swift)
- **Low**: Less common in assessments (PHP, Ruby)

---

## 🎨 Harness Layer Requirements

### **What Each Harness Needs to Support**

#### **1. Input Pattern Support**
All harnesses should support the same 8 input kinds:
- `nums_target`
- `array_only`
- `string_param`
- `two_params`
- `tree`
- `graph`
- `oop`
- `raw`

#### **2. Function Detection**
Each harness must parse code to find:
- Class methods (e.g., `class Solution { method() {...} }`)
- Standalone functions (e.g., `function method() {...}`)
- Match function arity to expected input parameters

#### **3. Data Structure Helpers**
Each harness needs helpers for:
- **Linked Lists**: Convert arrays ↔ ListNode structures
- **Binary Trees**: Convert arrays ↔ TreeNode structures
- **Graphs**: Convert edges/adjacency lists ↔ graph structures

#### **4. Output Formatting**
- Wrap execution in main/entry point
- Call detected function with parsed inputs
- Format output as JSON string
- Handle errors gracefully

#### **5. Language-Specific Considerations**

**Java:**
- `public class Solution { public int[] method(int[] nums, int target) {...} }`
- Main method wrapper
- JSON parsing/output (use library like Gson or Jackson)

**C++:**
- `class Solution { public: vector<int> method(...) {...} };`
- Main function wrapper
- JSON parsing/output (use nlohmann/json or similar)

**C:**
- Function-based: `int* twoSum(int* nums, int numsSize, int target, int* returnSize) {...}`
- Main function wrapper
- Manual JSON formatting (or use cJSON library)

**C#:**
- `public class Solution { public int[] TwoSum(int[] nums, int target) {...} }`
- Main method wrapper
- JSON parsing/output (use System.Text.Json)

**Go:**
- `func twoSum(nums []int, target int) []int {...}`
- Main function wrapper
- JSON encoding/decoding (use `encoding/json`)

**Rust:**
- `impl Solution { pub fn two_sum(&self, nums: Vec<i32>, target: i32) -> Vec<i32> {...} }`
- Main function wrapper
- JSON serialization (use `serde_json`)

**Swift:**
- `class Solution { func twoSum(_ nums: [Int], _ target: Int) -> [Int] {...} }`
- Main entry point
- JSON encoding/decoding (use `Codable`)

**PHP:**
- `class Solution { public function twoSum($nums, $target) {...} }`
- Entry point wrapper
- JSON encoding/decoding (use `json_encode/json_decode`)

**Ruby:**
- `class Solution def two_sum(nums, target) ... end end`
- Entry point wrapper
- JSON encoding/decoding (use `JSON` module)

---

## 📐 Implementation Strategy

### **Option 1: Individual Harness Files (Recommended)**
Create separate harness files for each language:
```
src/lib/harness/
├── javascript.ts  ✅ (exists)
├── python.ts      ✅ (exists)
├── java.ts        ❌ (needed)
├── cpp.ts         ❌ (needed)
├── c.ts           ❌ (needed)
├── csharp.ts      ❌ (needed)
├── go.ts          ❌ (needed)
├── rust.ts        ❌ (needed)
├── swift.ts       ❌ (needed)
├── php.ts         ❌ (needed)
└── ruby.ts        ❌ (needed)
```

**Pros:**
- Clear separation of concerns
- Easy to maintain and test
- Language-specific optimizations
- Follows existing pattern

**Cons:**
- More files to maintain
- Some code duplication

### **Option 2: Unified Harness Builder**
Create a single harness builder with language-specific generators:
```
src/lib/harness/
├── index.ts       (unified builder)
├── javascript.ts  ✅ (exists)
├── python.ts      ✅ (exists)
└── generators/
    ├── java.ts
    ├── cpp.ts
    └── ...
```

**Pros:**
- Single entry point
- Shared utilities
- Easier to add new languages

**Cons:**
- More complex refactoring
- Less clear separation

### **Recommendation: Option 1**
Follow the existing pattern with individual files for clarity and maintainability.

---

## 🔧 Implementation Details

### **Example: Java Harness Structure**

```typescript
// src/lib/harness/java.ts

export type JavaInputKind = 'nums_target' | 'array_only' | 'string_param' | 'two_params' | 'tree' | 'graph' | 'oop' | 'raw'

function javaListHelpers(): string {
  return [
    'class ListNode {',
    '    int val;',
    '    ListNode next;',
    '    ListNode(int val) { this.val = val; }',
    '    ListNode(int val, ListNode next) { this.val = val; this.next = next; }',
    '}',
    '// Helper methods...',
  ].join('\n')
}

export function buildHarnessJava(
  kind: JavaInputKind,
  params: { ... },
  candidates: string[],
  primaryFnName: string
): string {
  // Similar structure to JavaScript/Python harnesses
  // Generate main method that:
  // 1. Parses JSON input
  // 2. Converts to data structures
  // 3. Calls candidate function
  // 4. Formats output as JSON
}
```

### **Integration Points**

**1. Update `wrapCodeForExecution()`** (`src/lib/judge0Client.ts:183-457`)
```typescript
import { buildHarnessJava } from '@/lib/harness/java'
import { buildHarnessCpp } from '@/lib/harness/cpp'
// ... other imports

if (lang === 'java') {
  // Detect input kind, function names, etc.
  harness = buildHarnessJava(inputKind, params, candidates, fnName)
  return { wrappedCode: `${sourceCode}\n${harness}`, processedStdin: '' }
}
// ... similar for other languages
```

**2. Function Detection**
Each harness needs language-specific regex patterns:
- Java: `public\s+\w+\s+\w+\s*\([^)]*\)\s*\{`
- C++: `\w+\s+\w+\s*\([^)]*\)\s*\{`
- C: `\w+\s+\w+\s*\([^)]*\)\s*\{`
- etc.

**3. Data Structure Helpers**
Each language needs:
- ListNode/TreeNode/Graph conversion helpers
- JSON parsing/formatting
- Array manipulation utilities

---

## 📈 Summary

### **Current State**
- ✅ **2 harness layers** (JavaScript, Python)
- ❌ **9 languages** lack harness support
- ⚠️ **Impact**: Non-JS/Python code questions may not work correctly for LeetCode-style problems

### **Required Actions**
1. **Create 9 new harness files** for missing languages
2. **Update `wrapCodeForExecution()`** to use new harnesses
3. **Add function detection** for each language
4. **Add data structure helpers** for each language
5. **Test each harness** with sample LeetCode problems

### **Priority Order**
1. **Java** (most common in enterprise assessments)
2. **C++** (common in technical interviews)
3. **C#** (common in .NET assessments)
4. **Go** (growing in cloud-native assessments)
5. **Rust** (growing in systems programming)
6. **C** (systems programming)
7. **Swift** (iOS/macOS assessments)
8. **PHP** (web development)
9. **Ruby** (web development)

### **Estimated Effort**
- **Per language**: 4-8 hours (function detection, data structures, JSON handling)
- **Total**: 36-72 hours for all 9 languages
- **Testing**: Additional 2-4 hours per language

---

## ✅ Conclusion

**YES, harness layers are needed** for all supported languages to ensure:
- Consistent behavior across all languages
- Proper LeetCode-style problem support
- Automatic function detection
- Structured input/output handling
- JSON-formatted results for comparison

The current implementation only covers 18% of supported languages. Adding harness layers for the remaining 9 languages will significantly improve code question functionality across the platform.

