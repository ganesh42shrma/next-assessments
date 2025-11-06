import { Schema, model, models } from 'mongoose'

const rubricSchema = new Schema({
  keywords: [String],
  mustInclude: [String],
  misconceptions: [String],
  partialCreditRules: {
    type: Map,
    of: Number,
  },
}, { _id: false })

// Per-language configuration for code questions
const codeTestCaseSchema = new Schema({
  input: { type: String, default: '' },
  expectedOutput: { type: String, default: '' },
  isHidden: { type: Boolean, default: true },
}, { _id: false })

const codeLanguageConfigSchema = new Schema({
  language: { type: String, required: true },
  preCode: { type: String, default: '' },
  exampleInput: { type: String, default: '' },
  exampleOutput: { type: String, default: '' },
  testCases: { type: [codeTestCaseSchema], default: [] },
}, { _id: false })

// AI Interview configuration schema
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
  customPrompt: {
    type: String,
    trim: true,
  },
}, { _id: false })

const questionSchema = new Schema({
  title: {
    type: String,
    trim: true,
  },
  prompt: {
    type: String,
    required: true,
    trim: true,
  },
  type: {
    type: String,
    enum: ['mcq', 'short', 'scenario', 'code', 'audio', 'ai-interview'],
    required: true,
  },
  options: [String], // For MCQ questions
  answerKey: String, // For MCQ and code questions
  rubric: rubricSchema,
  maxScore: {
    type: Number,
    required: true,
    min: 0,
  },
  rubricVersion: {
    type: Number,
    default: 1,
  },
  questionNumber: {
    type: Number,
  },
  // For code questions (multi-language support)
  codeConfigs: { type: [codeLanguageConfigSchema], default: [] },
  // Deprecated: kept for backward compatibility/readability
  language: String,
  // For AI Interview questions
  aiInterviewConfig: aiInterviewConfigSchema,
  isAIGenerated: { type: Boolean, default: false },
  isLeetCodeImported: { type: Boolean, default: false },
  leetCodeTitleSlug: String, // Store LeetCode slug for reference
  createdBy: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  organization: {
    type: Schema.Types.ObjectId,
    ref: 'Organization',
    required: true,
  },
}, {
  timestamps: true,
})

// Index for efficient queries
questionSchema.index({ type: 1 })
questionSchema.index({ createdBy: 1 })
questionSchema.index({ rubricVersion: 1 })
questionSchema.index({ isAIGenerated: 1 })
questionSchema.index({ isLeetCodeImported: 1 })
questionSchema.index({ organization: 1 })

// Auto-assign incremental questionNumber for code questions
questionSchema.pre('save', async function (next) {
  // Only set for code questions; leave others untouched
  // Avoid overriding if questionNumber already set
  if (this.type === 'code' && (this.questionNumber === undefined || this.questionNumber === null)) {
    const Model = this.constructor as any
    const latest = await Model.findOne({ type: 'code', questionNumber: { $ne: null } })
      .sort({ questionNumber: -1 })
      .select('questionNumber')
      .lean()
      .exec()
    this.questionNumber = latest?.questionNumber ? latest.questionNumber + 1 : 1
  }
  next()
})

export default models.Question || model('Question', questionSchema)
