import { Schema, model, models } from 'mongoose'
import bcrypt from 'bcryptjs'

const userSchema = new Schema({
  name: {
    type: String,
    required: true,
    trim: true,
  },
  email: {
    type: String,
    required: true,
    lowercase: true,
    trim: true,
  },
  password: {
    type: String,
    required: false,
    minlength: 6,
  },
  role: {
    type: String,
    enum: ['superadmin', 'admin', 'hr', 'user'],
    default: 'user',
  },
  emailVerified: {
    type: Boolean,
    default: false,
  },
  emailVerificationToken: {
    type: String,
    default: null,
  },
  emailVerificationExpires: {
    type: Date,
    default: null,
  },
  invitedBy: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    default: null,
  },
  invitedAt: {
    type: Date,
    default: null,
  },
  resetToken: {
    type: String,
    default: null,
  },
  resetExpires: {
    type: Date,
    default: null,
  },
  avatarUrl: {
    type: String,
    default: null,
    trim: true,
  },
  organization: {
    type: Schema.Types.ObjectId,
    ref: 'Organization',
    required: function() {
      // Superadmin doesn't need an organization
      return this.role !== 'superadmin'
    },
  },
  // Allow users to belong to multiple organizations (for future expansion)
  organizations: [{
    type: Schema.Types.ObjectId,
    ref: 'Organization',
  }],
}, {
  timestamps: true,
})

// Hash password before saving
userSchema.pre('save', async function(next) {
  // Skip password hashing if password is not set or not modified
  if (!this.isModified('password') || !this.password) return next()
  
  try {
    const salt = await bcrypt.genSalt(12)
    this.password = await bcrypt.hash(this.password, salt)
    next()
  } catch (error) {
    next(error as Error)
  }
})

// Compare password method
userSchema.methods.comparePassword = async function(candidatePassword: string) {
  if (!this.password) {
    return false
  }
  return bcrypt.compare(candidatePassword, this.password)
}

// Indexes - email is unique per organization (except superadmin)
userSchema.index({ email: 1, organization: 1 }, { 
  unique: true,
  partialFilterExpression: { organization: { $exists: true } }
})
userSchema.index({ email: 1 }, { 
  unique: true,
  partialFilterExpression: { role: 'superadmin' }
})
userSchema.index({ organization: 1 })
userSchema.index({ role: 1 })

export default models.User || model('User', userSchema)
