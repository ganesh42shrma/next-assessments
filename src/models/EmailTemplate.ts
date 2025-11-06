import { Schema, model, models } from 'mongoose'

const emailTemplateSchema = new Schema({
  key: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    lowercase: true,
  },
  name: {
    type: String,
    required: true,
    trim: true,
  },
  subject: {
    type: String,
    required: true,
  },
  html: {
    type: String,
    required: true,
  },
  updatedBy: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    default: null,
  },
  organization: {
    type: Schema.Types.ObjectId,
    ref: 'Organization',
    default: null, // null = global/system template
  },
}, {
  timestamps: true,
})

export type EmailTemplateDoc = {
  key: string
  name: string
  subject: string
  html: string
}

emailTemplateSchema.index({ key: 1, organization: 1 }, { unique: true, partialFilterExpression: { organization: { $ne: null } } })
emailTemplateSchema.index({ key: 1 }, { unique: true, partialFilterExpression: { organization: null } })
emailTemplateSchema.index({ organization: 1 })

export default models.EmailTemplate || model('EmailTemplate', emailTemplateSchema)




