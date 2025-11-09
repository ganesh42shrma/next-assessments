import mongoose, { Schema, Document } from 'mongoose'

export interface ITicket extends Document {
  title: string
  type: 'bug' | 'feature_request' | 'technical_issue' | 'account_issue' | 'billing' | 'other'
  description: string
  status: 'open' | 'in_progress' | 'resolved' | 'closed'
  priority: 'low' | 'medium' | 'high' | 'urgent'
  createdBy: mongoose.Types.ObjectId
  organization: mongoose.Types.ObjectId
  assignedTo?: mongoose.Types.ObjectId
  resolvedAt?: Date
  resolvedBy?: mongoose.Types.ObjectId
  resolution?: string
  createdAt: Date
  updatedAt: Date
}

const TicketSchema = new Schema<ITicket>(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },
    type: {
      type: String,
      enum: ['bug', 'feature_request', 'technical_issue', 'account_issue', 'billing', 'other'],
      required: true,
    },
    description: {
      type: String,
      required: true,
    },
    status: {
      type: String,
      enum: ['open', 'in_progress', 'resolved', 'closed'],
      default: 'open',
    },
    priority: {
      type: String,
      enum: ['low', 'medium', 'high', 'urgent'],
      default: 'medium',
    },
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
    assignedTo: {
      type: Schema.Types.ObjectId,
      ref: 'User',
    },
    resolvedAt: {
      type: Date,
    },
    resolvedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
    },
    resolution: {
      type: String,
    },
  },
  {
    timestamps: true,
  }
)

// Indexes for efficient queries
TicketSchema.index({ organization: 1, status: 1 })
TicketSchema.index({ createdBy: 1 })
TicketSchema.index({ type: 1 })
TicketSchema.index({ createdAt: -1 })

export default mongoose.models.Ticket || mongoose.model<ITicket>('Ticket', TicketSchema)

