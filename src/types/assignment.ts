import { Question } from './question'
import { User } from './roles'

export type AssignmentStatus = 'draft' | 'active' | 'completed'

export interface Assignment {
  _id: string
  title: string
  description?: string
  questions: string[] // Question IDs
  assignedTo: string[] // User IDs
  duration: number // in minutes
  status: AssignmentStatus
  expiresAt?: Date
  emailsSent: string[] // User IDs who received emails
  createdBy: string
  createdAt: Date
  updatedAt: Date
}

export interface AssignmentWithDetails extends Omit<Assignment, 'questions' | 'assignedTo'> {
  questions: Question[]
  assignedTo: User[]
}

export interface CreateAssignmentData {
  title: string
  description?: string
  questions: string[]
  assignedTo: string[]
  duration: number
  expiresAt?: Date
  createdBy?: string
}
