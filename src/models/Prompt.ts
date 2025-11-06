import { Schema, model, models } from 'mongoose'

export type PromptType = 
  | 'question_generation_mcq'
  | 'question_generation_short'
  | 'question_generation_scenario'
  | 'question_generation_code'
  | 'question_generation_audio'
  | 'grading_prompt'
  | 'overall_feedback_prompt'
  | 'ai_interview_technical'
  | 'ai_interview_behavioral'
  | 'ai_interview_mixed'
  | 'ai_interview_feedback'

const promptSchema = new Schema({
  type: {
    type: String,
    enum: [
      'question_generation_mcq',
      'question_generation_short',
      'question_generation_scenario',
      'question_generation_code',
      'question_generation_audio',
      'grading_prompt',
      'overall_feedback_prompt',
      'ai_interview_technical',
      'ai_interview_behavioral',
      'ai_interview_mixed',
      'ai_interview_feedback',
    ],
    required: true,
    unique: true,
  },
  title: {
    type: String,
    required: true,
    trim: true,
  },
  description: {
    type: String,
    trim: true,
  },
  prompt: {
    type: String,
    required: true,
  },
  variables: {
    type: [String],
    default: [],
  },
  isActive: {
    type: Boolean,
    default: true,
  },
  version: {
    type: Number,
    default: 1,
  },
  updatedBy: {
    type: Schema.Types.ObjectId,
    ref: 'User',
  },
  organization: {
    type: Schema.Types.ObjectId,
    ref: 'Organization',
    default: null, // null = global/system prompt
  },
}, {
  timestamps: true,
})

promptSchema.index({ type: 1, organization: 1 }, { unique: true, partialFilterExpression: { organization: { $ne: null } } })
promptSchema.index({ type: 1 }, { unique: true, partialFilterExpression: { organization: null } })
promptSchema.index({ isActive: 1 })
promptSchema.index({ organization: 1 })

export default models.Prompt || model('Prompt', promptSchema)

