import { Schema, model, models } from 'mongoose'

const organizationSchema = new Schema({
  name: {
    type: String,
    required: true,
    trim: true,
  },
  slug: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true,
    // Slug should be URL-friendly (alphanumeric, hyphens, underscores)
    match: [/^[a-z0-9_-]+$/, 'Slug must contain only lowercase letters, numbers, hyphens, and underscores'],
  },
  domain: {
    type: String,
    trim: true,
    lowercase: true,
    // Optional: allow email domain matching for auto-tenant detection
  },
  settings: {
    logo: {
      type: String,
      default: null,
    },
    primaryColor: {
      type: String,
      default: '#000000',
    },
    allowUserRegistration: {
      type: Boolean,
      default: false,
    },
    maxUsers: {
      type: Number,
      default: null, // null = unlimited
    },
  },
  subscription: {
    plan: {
      type: String,
      enum: ['free', 'basic', 'professional', 'enterprise'],
      default: 'free',
    },
    status: {
      type: String,
      enum: ['active', 'suspended', 'cancelled'],
      default: 'active',
    },
    expiresAt: Date,
  },
  owner: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  members: [{
    type: Schema.Types.ObjectId,
    ref: 'User',
  }],
  isActive: {
    type: Boolean,
    default: true,
  },
}, {
  timestamps: true,
})

// Indexes
organizationSchema.index({ slug: 1 }, { unique: true })
organizationSchema.index({ domain: 1 })
organizationSchema.index({ owner: 1 })
organizationSchema.index({ isActive: 1 })

// Ensure slug is unique and valid
organizationSchema.pre('save', async function(next) {
  if (this.isModified('slug')) {
    const OrganizationModel = (this as any).constructor as any
    const existing = await OrganizationModel.findOne({ slug: (this as any).slug, _id: { $ne: (this as any)._id } })
    if (existing) {
      return next(new Error('Organization slug must be unique'))
    }
  }
  next()
})

export default models.Organization || model('Organization', organizationSchema)

