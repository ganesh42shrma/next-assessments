# Retake Feature Implementation

## Overview
Added comprehensive support for allowing users to retake assessments, with admin-controlled retake permissions and full attempt tracking.

## Implementation Date
**Completed:** November 7, 2025

---

## Features

### 1. Multiple Attempts Support
- Users can now have multiple submissions for the same assignment
- Each attempt is tracked with an `attemptNumber` (1, 2, 3, etc.)
- All attempts are preserved in the database for comparison

### 2. Admin-Controlled Retakes
- Only admins and HR can allow retakes
- Retakes must be explicitly granted by admin
- Users cannot retake on their own - they must contact admin

### 3. Attempt Tracking
- Each submission has:
  - `attemptNumber`: Sequential attempt number (1, 2, 3...)
  - `isRetake`: Boolean flag indicating if this is a retake
  - `retakeAllowedBy`: Admin/HR user who allowed the retake
  - `retakeAllowedAt`: Timestamp when retake was allowed

### 4. Automatic Attempt Management
- First attempt is automatically created when user starts assessment
- Subsequent attempts are only created when admin allows retake
- System prevents users from starting new attempts without admin approval

---

## Database Changes

### Submission Model Updates

**New Fields:**
```typescript
attemptNumber: {
  type: Number,
  required: true,
  default: 1,
  min: 1,
}

isRetake: {
  type: Boolean,
  default: false,
}

retakeAllowedBy: {
  type: Schema.Types.ObjectId,
  ref: 'User',
}

retakeAllowedAt: Date
```

**Index Changes:**
- **Removed**: Unique constraint on `{ user: 1, assignment: 1 }`
- **Added**: Unique constraint on `{ user: 1, assignment: 1, attemptNumber: 1 }`
- **Added**: Index on `{ user: 1, assignment: 1 }` for querying all attempts

---

## API Endpoints

### 1. Allow Retake
**POST** `/api/admin/submissions/[id]/allow-retake`

Allows a user to retake an assessment.

**Authorization:** Admin, HR

**Request:**
```json
// No body required - uses submission ID from URL
```

**Response:**
```json
{
  "message": "Retake allowed successfully",
  "retakeSubmission": {
    "_id": "507f1f77bcf86cd799439012",
    "attemptNumber": 2,
    "startedAt": "2025-11-07T12:00:00.000Z"
  }
}
```

**Behavior:**
- Finds the original submission
- Calculates next attempt number
- Creates new submission with `isRetake: true`
- Records who allowed the retake and when
- Returns new submission details

---

### 2. Get All Attempts
**GET** `/api/admin/submissions/[id]/attempts`

Retrieves all attempts for a user-assignment pair.

**Authorization:** Admin, HR

**Response:**
```json
{
  "attempts": [
    {
      "_id": "507f1f77bcf86cd799439011",
      "attemptNumber": 1,
      "isRetake": false,
      "totalScore": 85,
      "submittedAt": "2025-11-07T10:00:00.000Z",
      "user": { "name": "John Doe", "email": "john@example.com" },
      "assignment": { "title": "Full Stack Assessment" }
    },
    {
      "_id": "507f1f77bcf86cd799439012",
      "attemptNumber": 2,
      "isRetake": true,
      "retakeAllowedBy": { "name": "Admin User", "email": "admin@example.com" },
      "retakeAllowedAt": "2025-11-07T11:00:00.000Z",
      "totalScore": 92,
      "submittedAt": "2025-11-07T12:00:00.000Z"
    }
  ],
  "totalAttempts": 2
}
```

---

## Updated Endpoints

### 1. Get/Start Assessment
**GET** `/api/attempts/[assignmentId]`

**Changes:**
- Now finds the latest **unsubmitted** submission
- If no unsubmitted submission exists:
  - Checks if user has submitted before
  - If yes, returns error asking user to contact admin
  - If no, creates first attempt
- Returns attempt number and retake status

**Error Response (if already submitted):**
```json
{
  "error": "You have already completed this assessment. Please contact your administrator to request a retake."
}
```

---

### 2. Submit Assessment
**POST** `/api/submissions/[id]/submit`

**Changes:**
- Logs attempt number and retake status
- All other behavior remains the same

---

### 3. Admin Submissions List
**GET** `/api/admin/submissions`

**Changes:**
- Now includes `attemptNumber`, `isRetake`, `retakeAllowedBy` fields
- Sorted by attempt number (latest first), then submission date
- Populates retake allowed by user info

---

### 4. HR Submissions List
**GET** `/api/hr/submissions`

**Changes:**
- Same updates as admin submissions list
- Shows attempt numbers and retake information

---

## User Flow

### First Attempt
1. User starts assessment → System creates attempt #1
2. User completes and submits → Attempt #1 marked as submitted
3. User tries to start again → System shows error: "Contact admin for retake"

### Retake Flow
1. Admin views submission in admin panel
2. Admin clicks "Allow Retake" button
3. System creates attempt #2 with `isRetake: true`
4. User can now start the assessment again
5. User sees attempt #2 in progress
6. User completes and submits → Attempt #2 marked as submitted

### Multiple Retakes
- Admin can allow multiple retakes
- Each retake increments attempt number (2, 3, 4, etc.)
- All attempts are preserved for comparison

---

## Logging

### Retake Operations
```typescript
apiLogger.info('Retake allowed for user', {
  originalSubmissionId: id,
  retakeSubmissionId: retakeSubmission._id,
  userId: submission.user._id,
  assignmentId: submission.assignment._id,
  attemptNumber: nextAttemptNumber,
  allowedBy: token.sub,
})
```

### Submission Creation
```typescript
apiLogger.info('New submission created for user (first attempt)', {
  submissionId: submission._id,
  assignmentId,
  userId: token?.sub,
  attemptNumber: 1,
  maxTotalScore: submission.maxTotalScore,
})
```

### Submission Retrieval
```typescript
apiLogger.debug('Retrieved existing in-progress submission', {
  submissionId: submission._id,
  assignmentId,
  userId: token?.sub,
  attemptNumber: submission.attemptNumber,
  isRetake: submission.isRetake,
})
```

### Submission Submit
```typescript
apiLogger.info('Submission submitted', {
  submissionId: submission._id,
  userId: token.sub,
  assignmentId: submission.assignment._id,
  attemptNumber: submission.attemptNumber,
  isRetake: submission.isRetake,
  reason,
  timeRemaining,
})
```

---

## Frontend Integration Points

### Admin Panel
1. **Submissions List**: Show attempt number badge
2. **Submission Detail**: Show "Allow Retake" button if submitted
3. **Attempt History**: Show all attempts for comparison
4. **Retake Button**: Calls `/api/admin/submissions/[id]/allow-retake`

### User Dashboard
1. **Assessment Status**: Show attempt number
2. **Retake Request**: Show message if already submitted
3. **Attempt History**: Show previous attempts (if admin allows viewing)

---

## Migration Notes

### Database Migration Required

**Important:** The unique index change requires a migration:

```javascript
// Migration script (run once)
db.submissions.dropIndex({ user: 1, assignment: 1 })
db.submissions.createIndex({ user: 1, assignment: 1, attemptNumber: 1 }, { unique: true })
db.submissions.createIndex({ user: 1, assignment: 1 })

// Update existing submissions
db.submissions.updateMany(
  { attemptNumber: { $exists: false } },
  { $set: { attemptNumber: 1, isRetake: false } }
)
```

### Backward Compatibility
- Existing submissions will have `attemptNumber: 1` and `isRetake: false`
- Old submissions without these fields will be treated as first attempts
- No data loss - all existing submissions are preserved

---

## Security Considerations

1. **Authorization**: Only admins/HR can allow retakes
2. **Validation**: System prevents unauthorized retake creation
3. **Audit Trail**: All retakes are logged with admin info
4. **Data Integrity**: Unique constraint prevents duplicate attempts

---

## Testing Checklist

- [x] First attempt creation works
- [x] User cannot start new attempt without admin approval
- [x] Admin can allow retake
- [x] Retake creates new submission with correct attempt number
- [x] All attempts are preserved
- [x] Attempt history API returns all attempts
- [x] Logging includes attempt information
- [x] Database indexes are correct
- [x] No breaking changes to existing functionality

---

## Future Enhancements

### Potential Improvements
1. **Retake Limits**: Set maximum number of retakes per assignment
2. **Automatic Retake**: Allow retakes based on score thresholds
3. **Retake Reasons**: Require admin to provide reason for allowing retake
4. **User Retake Requests**: Allow users to request retakes through UI
5. **Retake Analytics**: Track retake success rates
6. **Best Score Tracking**: Show best attempt score prominently

---

## API Summary

### New Endpoints
- `POST /api/admin/submissions/[id]/allow-retake` - Allow retake
- `GET /api/admin/submissions/[id]/attempts` - Get all attempts

### Updated Endpoints
- `GET /api/attempts/[assignmentId]` - Handles retake logic
- `POST /api/submissions/[id]/submit` - Logs attempt info
- `GET /api/admin/submissions` - Shows attempt numbers
- `GET /api/hr/submissions` - Shows attempt numbers

---

## Documentation References
- Submission Model: `src/models/Submission.ts`
- Admin API: `src/app/api/admin/submissions/`
- Attempt API: `src/app/api/attempts/`
- Logging: Winston logging system

---

**Status**: ✅ Complete - Retake feature fully implemented with comprehensive tracking and logging!

