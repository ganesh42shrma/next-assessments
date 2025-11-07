import { Schema, model, models } from 'mongoose'

const notificationSchema = new Schema({
  user: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  title: { type: String, required: true },
  body: { type: String, required: true },
  type: { type: String, default: 'info' },
  readAt: { type: Date, default: null, index: true },
  meta: { type: Schema.Types.Mixed, default: {} },
}, { timestamps: true })

export default models.Notification || model('Notification', notificationSchema)




