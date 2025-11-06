# AI Interview Question Type - Integration Plan

## 📋 Overview

Adding a new question type "AI Interview" that uses OpenAI Realtime API to conduct voice-based interviews. The interview will be conducted in real-time, and feedback will be generated at the end.

## 🎯 Requirements

1. **Question Type**: "AI Interview" (`ai-interview`)
2. **Admin/HR Configuration**:
   - Interview type selection (Technical, Behavioral, etc.)
   - Duration selection (2-10 minutes)
   - Custom system prompt/requirements
3. **User Experience**:
   - Real-time voice interview using OpenAI Realtime API
   - Visual feedback during interview (timer, transcript)
   - One-liner feedback at end
4. **HR/Admin Experience**:
   - Detailed feedback with transcript analysis
   - Performance metrics

## 🔌 Integration Points Analysis

### **1. Type Definitions & Constants**

**Files to Modify:**
- `src/types/question.ts` - Add `'ai-interview'` to QuestionType
- `src/utils/constants.ts` - Add `AI_INTERVIEW: 'ai-interview'` to QUESTION_TYPES
- `src/utils/validators.ts` - Add validation for AI interview questions

**Changes:**
```typescript
// src/types/question.ts
export type QuestionType = 'mcq' | 'short' | 'scenario' | 'code' | 'audio' | 'ai-interview'

// Add interface for AI Interview config
export interface AIInterviewConfig {
  interviewType: 'technical' | 'behavioral' | 'mixed' | 'custom'
  durationMinutes: number // 2-10
  customPrompt?: string // For custom interview type
}
```

### **2. Database Schema (Question Model)**

**File:** `src/models/Question.ts`

**Changes:**
- Add `ai-interview` to enum
- Add `aiInterviewConfig` schema field

```typescript
const aiInterviewConfigSchema = new Schema({
  interviewType: {
    type: String,
    enum: ['technical', 'behavioral', 'mixed', 'custom'],
    required: true,
  },
  durationMinutes: {
    type: Number,
    min: 2,
    max: 10,
    required: true,
  },
  customPrompt: String,
}, { _id: false })

// In questionSchema:
aiInterviewConfig: aiInterviewConfigSchema,
```

### **3. Submission Model**

**File:** `src/models/Submission.ts`

**Changes:**
- Add `aiInterviewResult` schema for storing interview data

```typescript
const aiInterviewResultSchema = new Schema({
  transcript: String, // Full conversation transcript
  duration: Number, // Actual duration in seconds
  startedAt: Date,
  endedAt: Date,
  userFeedback: String, // One-liner for user
  detailedFeedback: String, // Detailed feedback for HR/Admin
  evaluation: {
    communication: Number, // 0-10
    technicalKnowledge: Number, // 0-10
    problemSolving: Number, // 0-10
    overallScore: Number, // 0-10
  },
}, { _id: false })

// In questionResponseSchema:
aiInterviewResult: aiInterviewResultSchema,
```

### **4. Question Form (Admin/HR)**

**Files to Modify:**
- `src/components/question-form/Fields.tsx` - Add AI Interview form fields
- `src/components/question-form/schema.ts` - Add validation schema
- `src/components/question-form/useQuestionForm.ts` - Add state management

**New Fields Needed:**
- Interview type dropdown (Technical, Behavioral, Mixed, Custom)
- Duration selector (2-10 minutes)
- Custom prompt textarea (if custom selected)

### **5. Question Display Component (User)**

**New File:** `src/components/questions/AIInterviewQuestion.tsx`

**Features:**
- Connect to OpenAI Realtime API via WebSocket
- Voice input/output handling
- Timer display
- Live transcript display
- Start/Stop controls
- Auto-submit when duration expires

**Integration:**
- Add to `src/app/(user)/assessments/[id]/components/QuestionCard.tsx`
- Handle answer storage (transcript + metadata)

### **6. API Routes**

**New Files:**
- `src/app/api/openai/realtime/route.ts` - Proxy for OpenAI Realtime API
- `src/app/api/openai/interview/feedback/route.ts` - Generate feedback after interview

**Functionality:**
- `POST /api/openai/realtime` - Create session token/connection
- `POST /api/openai/interview/feedback` - Generate feedback from transcript

### **7. OpenAI Realtime API Integration**

**New File:** `src/lib/openaiRealtime.ts`

**Features:**
- WebSocket connection management
- Audio streaming (input/output)
- Transcript collection
- Session management

### **8. Grading Service**

**File:** `src/lib/gradingService.ts`

**Changes:**
- Add `gradeAIInterview()` function
- Generate feedback using OpenAI API
- Score calculation based on evaluation metrics

### **9. Results Display**

**Files to Modify:**
- `src/components/FeedbackCard.tsx` - Display AI Interview feedback
- `src/app/(user)/results/[submissionId]/page.tsx` - Show user feedback
- `src/app/(hr)/submissions/[id]/components/QuestionBreakdown.tsx` - Show detailed feedback

### **10. Environment Variables**

**File:** `env.example`

**Add:**
```env
# OpenAI API Configuration
OPENAI_API_KEY=your-openai-api-key-here
```

## 📊 Data Flow

### **Question Creation Flow:**
```
Admin/HR creates question
  ↓
Selects "AI Interview" type
  ↓
Configures: interview type, duration, custom prompt
  ↓
Saves to database with aiInterviewConfig
```

### **Interview Execution Flow:**
```
User starts assessment
  ↓
Encounters AI Interview question
  ↓
Clicks "Start Interview"
  ↓
WebSocket connection to OpenAI Realtime API (via proxy)
  ↓
Voice conversation (2-10 minutes)
  ↓
Transcript collected in real-time
  ↓
Timer expires or user ends interview
  ↓
Transcript saved to submission response
  ↓
Feedback generation triggered (async)
  ↓
Feedback saved to submission
```

### **Feedback Generation Flow:**
```
Interview ends
  ↓
Transcript sent to OpenAI API
  ↓
System prompt + interview type + transcript → GPT-4
  ↓
Generate:
  - User feedback (one-liner)
  - Detailed feedback (HR/Admin)
  - Evaluation scores (communication, technical, problem-solving)
  ↓
Save to aiInterviewResult in submission
```

## 🗂️ File Structure

```
src/
├── types/
│   └── question.ts (MODIFY - add ai-interview type)
├── utils/
│   ├── constants.ts (MODIFY - add AI_INTERVIEW)
│   └── validators.ts (MODIFY - add validation)
├── models/
│   ├── Question.ts (MODIFY - add aiInterviewConfig)
│   └── Submission.ts (MODIFY - add aiInterviewResult)
├── components/
│   ├── questions/
│   │   └── AIInterviewQuestion.tsx (NEW)
│   └── question-form/
│       ├── Fields.tsx (MODIFY - add AI interview fields)
│       ├── schema.ts (MODIFY - add validation)
│       └── useQuestionForm.ts (MODIFY - add state)
├── app/
│   ├── api/
│   │   └── openai/
│   │       ├── realtime/
│   │       │   └── route.ts (NEW - WebSocket proxy)
│   │       └── interview/
│   │           └── feedback/
│   │               └── route.ts (NEW - feedback generation)
│   └── (user)/
│       └── assessments/
│           └── [id]/
│               └── components/
│                   └── QuestionCard.tsx (MODIFY - add case)
├── lib/
│   ├── openaiRealtime.ts (NEW - OpenAI integration)
│   └── gradingService.ts (MODIFY - add gradeAIInterview)
└── components/
    └── FeedbackCard.tsx (MODIFY - display AI interview feedback)
```

## 🔧 Implementation Checklist

### **Phase 1: Type Definitions & Schema**
- [ ] Add `ai-interview` to QuestionType
- [ ] Add to QUESTION_TYPES constant
- [ ] Create AIInterviewConfig interface
- [ ] Add aiInterviewConfig to Question schema
- [ ] Add aiInterviewResult to Submission schema
- [ ] Update validators

### **Phase 2: Question Form (Admin)**
- [ ] Add AI Interview option to type selector
- [ ] Add interview type dropdown
- [ ] Add duration selector (2-10 minutes)
- [ ] Add custom prompt textarea
- [ ] Update form validation schema
- [ ] Update form state management

### **Phase 3: OpenAI Integration**
- [ ] Create OpenAI Realtime API client
- [ ] Implement WebSocket proxy endpoint
- [ ] Handle audio streaming
- [ ] Implement transcript collection
- [ ] Create feedback generation endpoint

### **Phase 4: Question Component (User)**
- [ ] Create AIInterviewQuestion component
- [ ] Implement WebSocket connection
- [ ] Add timer display
- [ ] Add transcript display
- [ ] Implement audio controls
- [ ] Handle interview start/stop
- [ ] Auto-save transcript

### **Phase 5: Grading & Feedback**
- [ ] Implement gradeAIInterview function
- [ ] Generate user feedback (one-liner)
- [ ] Generate detailed feedback
- [ ] Calculate evaluation scores
- [ ] Save to submission

### **Phase 6: Results Display**
- [ ] Update FeedbackCard for AI interview
- [ ] Show user feedback in results page
- [ ] Show detailed feedback in HR view
- [ ] Display evaluation metrics

### **Phase 7: Testing**
- [ ] Unit tests for OpenAI integration
- [ ] E2E test for interview flow
- [ ] Test feedback generation
- [ ] Test with different interview types

## 🧪 Test Cases Needed

### **E2E Test Scenarios:**

1. **Question Creation**
   - Admin creates AI Interview question
   - Sets interview type and duration
   - Saves successfully

2. **Interview Execution**
   - User starts interview
   - Voice conversation works
   - Transcript collected correctly
   - Timer expires correctly
   - Interview data saved

3. **Feedback Generation**
   - Feedback generated after interview
   - User sees one-liner feedback
   - HR sees detailed feedback
   - Evaluation scores calculated

4. **Results Display**
   - User results page shows feedback
   - HR dashboard shows detailed feedback
   - Transcript accessible

## ⚠️ Considerations

1. **WebSocket Security**: Need to proxy OpenAI Realtime API to avoid exposing API key
2. **Audio Handling**: Browser compatibility for WebRTC/MediaRecorder
3. **Transcript Storage**: May be large, consider compression
4. **Rate Limits**: OpenAI API rate limits
5. **Error Handling**: Network failures, API errors
6. **Cost**: OpenAI Realtime API usage costs

## 📝 Next Steps

1. Review and approve this plan
2. Set up OpenAI API key in environment
3. Implement Phase 1 (Type Definitions)
4. Implement Phase 2 (Question Form)
5. Implement Phase 3 (OpenAI Integration)
6. Implement Phase 4 (Question Component)
7. Implement Phase 5 (Grading)
8. Implement Phase 6 (Results Display)
9. Write E2E tests
10. Deploy and test

