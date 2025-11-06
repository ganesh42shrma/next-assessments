import { Schema, model, models } from 'mongoose'

const assignmentSchema = new Schema({
  title: {
    type: String,
    required: true,
    trim: true,
  },
  description: {
    type: String,
    trim: true,
  },
  questions: [{
    type: Schema.Types.ObjectId,
    ref: 'Question',
    required: true,
  }],
  assignedTo: [{
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  }],
  duration: {
    type: Number,
    required: true,
    min: 1, // Minimum 1 minute
  },
  status: {
    type: String,
    enum: ['draft', 'active', 'completed'],
    default: 'draft',
  },
  expiresAt: Date,
  emailsSent: [{
    type: Schema.Types.ObjectId,
    ref: 'User',
  }],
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

// Indexes for efficient queries
assignmentSchema.index({ status: 1 })
assignmentSchema.index({ assignedTo: 1 })
assignmentSchema.index({ createdBy: 1 })
assignmentSchema.index({ expiresAt: 1 })
assignmentSchema.index({ organization: 1 })

// Validation: Maximum 5 questions per assignment
assignmentSchema.pre('save', function(next) {
  if (this.questions.length > 5) {
    next(new Error('Assignment cannot have more than 5 questions'))
  } else {
    next()
  }
})

export default models.Assignment || model('Assignment', assignmentSchema)
