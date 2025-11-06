export type UserRole = 'superadmin' | 'admin' | 'hr' | 'user'

export interface User {
  _id: string
  name: string
  email: string
  password: string
  role: UserRole
  resetToken?: string
  resetExpires?: Date
  createdAt: Date
  updatedAt: Date
}

export interface SessionUser {
  id: string
  name: string
  email: string
  role: UserRole
}
