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
}, {
  timestamps: true,
})

// Indexes for efficient queries
submissionSchema.index({ user: 1, assignment: 1 }, { unique: true })
submissionSchema.index({ assignment: 1 })
submissionSchema.index({ submittedAt: 1 })
submissionSchema.index({ totalScore: 1 })

export default models.Submission || model('Submission', submissionSchema)
