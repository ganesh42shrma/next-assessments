# Project Overview & Compilation Assessment

## 📋 Project Overview

### **Project Type**
Next.js 16-based Assessment Platform with role-based access control (Admin, HR, User)

### **Core Purpose**
A comprehensive assessment platform that allows:
- Creating and managing coding questions with multiple language support
- Conducting assessments with various question types (MCQ, Short Answer, Scenario, Code, Audio)
- Executing and testing code submissions in real-time
- AI-powered grading using Hugging Face Inference SDK
- Generating PDF reports and sending results via email

### **Key Technologies**
- **Frontend**: Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS, ShadCN UI
- **Backend**: Next.js API Routes, Node.js
- **Database**: MongoDB with Mongoose ODM
- **Authentication**: NextAuth.js with JWT
- **State Management**: Redux Toolkit
- **Code Execution**: Self-hosted compiler service (Pyodide + Judge0-CE)
- **AI Grading**: Hugging Face Inference SDK (Kimi-K2-Instruct model)
- **Cloud Services**: AWS SES (email), AWS S3 (audio storage)

---

## 🔧 Compilation System Architecture

### **Overview**
The project uses a **hybrid compilation/execution system** that delegates all code execution to an external self-hosted compiler service. The application itself does NOT compile code directly - it acts as a client that:

1. **Wraps** user code with test harnesses
2. **Sends** wrapped code to an external compiler service
3. **Receives** execution results synchronously
4. **Processes** and displays results

### **Compilation Service**
- **URL**: `https://compiler.machinehack.com` (configurable via `COMPILER_SERVICE_URL` env var)
- **Architecture**: Self-hosted service combining:
  - **Pyodide** (for Python execution with data science libraries)
  - **Judge0-CE** (for multi-language code execution: C, C++, Java, JavaScript, etc.)

### **Key Files Involved in Compilation**

```
src/lib/judge0Client.ts          # Main compilation client (wrapper & routing logic)
src/lib/harness/javascript.ts    # JavaScript test harness builders
src/lib/harness/python.ts        # Python test harness builders
src/app/api/judge0/run/route.ts  # API endpoint for code execution
src/components/questions/CodeQuestion.tsx  # UI component for code input
```

---

## 🔄 How Compilation Works

### **Flow Diagram**

```
User Types Code
    ↓
CodeQuestion Component (Monaco Editor)
    ↓
User Clicks "Run Tests"
    ↓
POST /api/judge0/run
    ↓
wrapCodeForExecution() - Wraps code with test harness
    ↓
submitCodeAndWait() - Routes to appropriate compiler endpoint
    ↓
    ├─→ Python (language_id: 71)
    │       ↓
    │   POST / (Pyodide endpoint)
    │       ↓
    │   Returns: { stdout, stderr, time, memory, status }
    │
    └─→ Other Languages (C, C++, Java, JS, etc.)
            ↓
        POST /judge0-ce (Judge0-CE endpoint)
            ↓
        Returns: { stdout, stderr, compile_output, time, memory, status }
    ↓
Results displayed in UI
```

### **Step-by-Step Process**

#### **1. Code Input & Wrapping** (`wrapCodeForExecution()`)

**Location**: `src/lib/judge0Client.ts:155-429`

The system intelligently wraps user code with test harnesses based on detected input patterns:

**Input Pattern Detection:**
- `nums_target`: Array + target value (e.g., `[1,2,3], 5`)
- `array_only`: Single array input (e.g., `["flower","flow","flight"]`)
- `string_param`: Single string parameter (e.g., `"babad"`)
- `two_params`: Two parameters (e.g., `[[1,2],[3,4]]`)
- `tree`: Tree structure (e.g., `{"tree": [1,2,3,null]}`)
- `graph`: Graph structure (e.g., `{"n": 5, "edges": [[0,1],[1,2]]}`)
- `oop`: Object-oriented patterns (e.g., `{"className": "Solution", "method": "twoSum"}`)

**Function Detection:**
- Automatically detects function names from code
- Supports both class methods (`Solution.twoSum()`) and standalone functions
- Uses arity matching to select appropriate function candidates

**Harness Generation:**
- **JavaScript**: Wraps code with IIFE that calls candidate functions and logs JSON output
- **Python**: Wraps code with `if __name__ == "__main__"` block that calls functions and prints JSON

**Example Wrapping:**

**Input Code:**
```python
class Solution:
    def twoSum(self, nums, target):
        # user code here
        return [0, 1]
```

**Wrapped Output:**
```python
class Solution:
    def twoSum(self, nums, target):
        # user code here
        return [0, 1]

if __name__ == "__main__":
    import json
    nums = [2, 7, 11, 15]
    target = 9
    try:
        _sol = Solution()
        res = _sol.twoSum(nums, target)
    except Exception:
        res = None
    print(json.dumps(res))
```

#### **2. Language Routing** (`submitCodeAndWait()`)

**Location**: `src/lib/judge0Client.ts:135-153`

The system routes code execution based on language:

**Python (language_id: 71)**:
- Uses **Pyodide endpoint** (`POST /`)
- Supports `stdin` via `testCase` parameter
- Handles both standard library and external libraries (numpy, pandas, etc.)
- Response format: `{ stdout, stderr, time, memory, status: { id, description } }`

**Other Languages** (C, C++, Java, JavaScript, C#, PHP, Ruby, Go, Rust, Swift):
- Uses **Judge0-CE endpoint** (`POST /judge0-ce`)
- Does NOT support stdin (code must be self-contained)
- Provides `compile_output` for compilation errors
- Response format: `{ stdout, stderr, compile_output, time, memory, status: { id, description } }`

#### **3. Compiler Service Communication**

**Location**: `src/lib/judge0Client.ts:7-17`

```typescript
const COMPILER_SERVICE_URL = process.env.COMPILER_SERVICE_URL || 'https://compiler.machinehack.com'

const compilerClient = axios.create({
  baseURL: COMPILER_SERVICE_URL,
  headers: { 'Content-Type': 'application/json' },
  timeout: 30000, // 30 seconds timeout
})
```

**Python Execution** (`executePythonWithPyodide()`):
```typescript
POST / {
  sourceCode: string,
  testCase: string,      // stdin input
  expectedOutput: string,
  timeAllowed: number    // default: 5 seconds
}
```

**Other Languages** (`executeWithJudge0CE()`):
```typescript
POST /judge0-ce {
  source_code: string,
  language_id: number,   // Judge0 language ID (50=C, 63=JS, 54=C++, etc.)
  expected_output: string
}
```

#### **4. Result Processing**

**Status Codes:**
- `1` or `3`: Accepted (execution successful)
- `6`: Runtime Error
- Other: Various error states (compile error, time limit, etc.)

**Scoring Logic** (`getSubmissionScore()`):
- Compares `stdout` with `expectedOutput` (trimmed, normalized)
- Returns `1` if match, `0` otherwise
- If no expected output, returns `1` for successful execution

---

## 🎯 Supported Languages & Language IDs

**Location**: `src/utils/constants.ts:21-33`

```typescript
JUDGE0_LANGUAGES = {
  C: 50,
  PYTHON: 71,
  JAVASCRIPT: 63,
  JAVA: 62,
  CPP: 54,
  CSHARP: 51,
  PHP: 68,
  RUBY: 72,
  GO: 60,
  RUST: 73,
  SWIFT: 83,
}
```

---

## 📝 Code Wrapping Examples

### **JavaScript - Two Parameters**

**Input:**
```javascript
class Solution {
  addTwoNumbers(l1, l2) {
    // user code
  }
}
```

**stdin:** `[[2,4,3], [5,6,4]]`

**Wrapped:**
```javascript
class Solution {
  addTwoNumbers(l1, l2) {
    // user code
  }
}

;(() => {
  const a = [[2,4,3], [5,6,4]];
  const b = null;
  // Helper functions for ListNode conversion
  function ListNode(val, next){ /* ... */ }
  function arrToList(arr){ /* ... */ }
  // ... tries Solution.addTwoNumbers(a, b) or addTwoNumbers(a, b)
  console.log(JSON.stringify(res));
})();
```

### **Python - Array Input**

**Input:**
```python
class Solution:
    def longestCommonPrefix(self, strs):
        # user code
        return ""
```

**stdin:** `["flower","flow","flight"]`

**Wrapped:**
```python
class Solution:
    def longestCommonPrefix(self, strs):
        # user code
        return ""

if __name__ == "__main__":
    import json
    arr = ["flower","flow","flight"]
    try:
        _sol = Solution()
        res = _sol.longestCommonPrefix(arr)
    except Exception:
        res = None
    print(json.dumps(res))
```

---

## 🔍 Key Features of Compilation System

### **1. Intelligent Function Detection**
- Automatically detects function names from code structure
- Supports both class-based (`Solution.method()`) and standalone functions
- Uses arity matching to select appropriate candidates
- Falls back gracefully if detection fails

### **2. Input Pattern Recognition**
- Parses stdin to detect common LeetCode-style patterns
- Handles arrays, strings, trees, graphs, OOP patterns
- Converts between array and linked list representations automatically

### **3. Multi-Language Support**
- Python: Full support via Pyodide (includes data science libraries)
- Other languages: Via Judge0-CE (compiled languages supported)
- Different endpoints for different execution engines

### **4. Error Handling**
- Graceful fallbacks if function detection fails
- Comprehensive error logging with previews
- Timeout protection (30 seconds)
- Status code mapping for different error types

### **5. Test Case Execution**
- Supports multiple visible test cases in UI
- Hidden test cases run during grading
- Sequential execution with individual results
- Time and memory tracking per test case

---

## ⚠️ Limitations & Considerations

### **1. stdin Support**
- **Python**: Full stdin support via Pyodide endpoint
- **Other Languages**: No stdin support - code must be self-contained or wrapped

### **2. External Dependencies**
- **Python**: Supports external libraries via Pyodide (numpy, pandas, etc.)
- **Other Languages**: Limited to standard library (depends on Judge0-CE configuration)

### **3. Synchronous Execution**
- All code execution is synchronous (waits for result)
- 30-second timeout per request
- No async/background execution support

### **4. Compiler Service Dependency**
- **Critical dependency**: Application cannot function without compiler service
- No fallback mechanism if service is down
- Single point of failure for code execution

### **5. Security**
- Code execution happens on external service
- No local sandboxing or isolation
- Relies on compiler service for security

---

## 🚀 Usage Flow

### **During Assessment (User)**
1. User selects code question
2. Types code in Monaco editor
3. Clicks "Run Tests" button
4. System wraps code and sends to compiler service
5. Results displayed immediately (pass/fail per test case)

### **During Grading (Backend)**
1. Submission received with code answers
2. `gradeCode()` function called (`src/lib/gradingService.ts:151`)
3. All test cases (visible + hidden) executed
4. Results compared with expected outputs
5. Score calculated based on passing test cases
6. AI feedback generated (optional)

---

## 📊 Summary

### **Compilation Architecture:**
- ✅ **Hybrid**: Pyodide (Python) + Judge0-CE (other languages)
- ✅ **External Service**: All execution delegated to `compiler.machinehack.com`
- ✅ **Intelligent Wrapping**: Automatic test harness generation based on input patterns
- ✅ **Multi-language**: Supports 11 programming languages
- ✅ **Synchronous**: Immediate results (30s timeout)

### **Strengths:**
1. Separation of concerns (execution handled externally)
2. Intelligent code wrapping with pattern detection
3. Multi-language support with appropriate execution engines
4. Comprehensive error handling and logging

### **Areas for Improvement:**
1. Add fallback mechanism if compiler service is unavailable
2. Consider async execution for long-running code
3. Add local sandboxing/security validation
4. Support for more languages
5. Better error messages for compilation failures

---

## 🔗 Related Files Reference

- **Main Client**: `src/lib/judge0Client.ts`
- **API Endpoint**: `src/app/api/judge0/run/route.ts`
- **UI Component**: `src/components/questions/CodeQuestion.tsx`
- **Grading Logic**: `src/lib/gradingService.ts:151-332`
- **Harness Builders**: `src/lib/harness/javascript.ts`, `src/lib/harness/python.ts`
- **Constants**: `src/utils/constants.ts`

