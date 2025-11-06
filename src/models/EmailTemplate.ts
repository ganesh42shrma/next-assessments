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
}, {
  timestamps: true,
})

export type EmailTemplateDoc = {
  key: string
  name: string
  subject: string
  html: string
}

export default models.EmailTemplate || model('EmailTemplate', emailTemplateSchema)




