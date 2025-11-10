import { Schema, model, models } from 'mongoose'

const aiFeedbackSchema = new Schema({
  correctness: {
    type: String,
    enum: ['Correct', 'Partially Correct', 'Incorrect'],
    required: true,
  },
  score: {
    type: Number,
    required: true,
    min: 0,
  },
  rationale: {
    type: String,
    required: true,
  },
  suggestions: [String],
  flaggedIssues: [String],
}, { _id: false })

const judge0ResultSchema = new Schema({
  status: {
    id: Number,
    description: String,
  },
  stdout: String,
  stderr: String,
  compile_output: String,
  time: String,
  memory: String,
}, { _id: false })

// AI Interview result schema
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

const questionResponseSchema = new Schema({
  questionId: {
    type: Schema.Types.ObjectId,
    ref: 'Question',
    required: true,
  },
  answer: {
    type: String,
    default: '',
  },
  aiInput: {
    model: { type: String },
    prompt: { type: String },
  },
  aiFeedback: aiFeedbackSchema,
  judge0Result: judge0ResultSchema,
  aiInterviewResult: aiInterviewResultSchema,
  score: {
    type: Number,
    required: true,
    min: 0,
    default: 0,
  },
}, { _id: false })

const submissionSchema = new Schema({
  user: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  assignment: {
    type: Schema.Types.ObjectId,
    ref: 'Assignment',
    required: true,
  },
  responses: [questionResponseSchema],
  totalScore: {
    type: Number,
    required: true,
    min: 0,
    default: 0,
  },
  maxTotalScore: {
    type: Number,
    required: true,
    min: 0,
  },
  feedbackGenerated: {
    type: Boolean,
    default: false,
  },
  overallFeedback: {
    userFeedback: {
      type: String,
      description: 'Candidate-facing overall assessment feedback',
    },
    hrSummary: {
      type: String,
      description: 'HR-facing detailed overall assessment summary',
    },
    strengths: [String],
    weaknesses: [String],
    recommendations: [String],
    overallScore: {
      type: Number,
      min: 0,
      max: 100,
      description: 'Overall assessment score as percentage',
    },
  },
  startedAt: {
    type: Date,
    required: true,
    default: Date.now,
  },
  submittedAt: Date,
  timeRemaining: {
    type: Number,
    min: 0,
    default: 0,
  },
  proctoringViolations: {
    type: Number,
    default: 0,
    min: 0,
  },
  violationDetails: [{
    type: { type: String },
    timestamp: Date,
    details: Schema.Types.Mixed,
  }],
  submissionReason: {
    type: String,
    enum: ['completed', 'time_expired', 'max_violations', 'manual'],
    default: 'completed',
  },
  organization: {
    type: Schema.Types.ObjectId,
    ref: 'Organization',
    required: true,
  },
  attemptNumber: {
    type: Number,
    required: true,
    default: 1,
    min: 1,
  },
  isRetake: {
    type: Boolean,
    default: false,
  },
  retakeAllowedBy: {
    type: Schema.Types.ObjectId,
    ref: 'User',
  },
  retakeAllowedAt: Date,
  resultsPublished: {
    type: Boolean,
    default: false,
    description: 'Whether results are published and visible to the participant',
  },
  resultsPublishedAt: {
    type: Date,
    description: 'Timestamp when results were published',
  },
  resultsPublishedBy: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    description: 'Admin/HR who published the results',
  },
}, {
  timestamps: true,
})

// Indexes for efficient queries
// Changed: Remove unique constraint, allow multiple attempts per user-assignment
submissionSchema.index({ user: 1, assignment: 1, attemptNumber: 1 }, { unique: true })
submissionSchema.index({ assignment: 1 })
submissionSchema.index({ submittedAt: 1 })
submissionSchema.index({ totalScore: 1 })
submissionSchema.index({ organization: 1 })
submissionSchema.index({ user: 1, assignment: 1 }) // For querying all attempts

export default models.Submission || model('Submission', submissionSchema)
