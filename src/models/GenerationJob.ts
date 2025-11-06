import { Schema, model, models } from 'mongoose'

const generationJobSchema = new Schema({
  jobId: { type: String, required: true, unique: true },
  adminId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  status: {
    type: String,
    enum: ['initiating', 'in_progress', 'completed', 'failed'],
    default: 'initiating',
  },
  config: {
    jdText: String,
    questionCounts: {
      mcq: { type: Number, default: 0 },
      short: { type: Number, default: 0 },
      scenario: { type: Number, default: 0 },
      code: { type: Number, default: 0 },
      audio: { type: Number, default: 0 },
    },
    difficulty: String,
    techStack: [String],
    codeLanguages: [String],
  },
  progress: {
    total: { type: Number, default: 0 },
    completed: { type: Number, default: 0 },
    failed: { type: Number, default: 0 },
  },
  generatedQuestions: [
    {
      type: Schema.Types.ObjectId,
      ref: 'Question',
    },
  ],
  errors: [String],
  organization: {
    type: Schema.Types.ObjectId,
    ref: 'Organization',
    required: true,
  },
}, { timestamps: true, suppressReservedKeysWarning: true })

generationJobSchema.index({ status: 1 })
generationJobSchema.index({ organization: 1 })
generationJobSchema.index({ adminId: 1 })

export default models.GenerationJob || model('GenerationJob', generationJobSchema)


