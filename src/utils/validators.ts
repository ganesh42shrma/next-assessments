import { z } from 'zod'
import { QUESTION_TYPES, ROLES, ASSIGNMENT_STATUS } from './constants'

export const userSchema = z.object({
  name: z.string().min(1, 'Name is required').max(100, 'Name too long'),
  email: z.string().email('Invalid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  role: z.enum([ROLES.ADMIN, ROLES.HR, ROLES.USER]).optional(),
})

export const loginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(1, 'Password is required'),
})

export const questionSchema = z.object({
  title: z.string().optional(),
  prompt: z.string().min(1, 'Prompt is required'),
  type: z.enum([QUESTION_TYPES.MCQ, QUESTION_TYPES.SHORT, QUESTION_TYPES.SCENARIO, QUESTION_TYPES.CODE, QUESTION_TYPES.AUDIO]),
  options: z.array(z.string()).optional(),
  answerKey: z.string().optional(),
  rubric: z.object({
    keywords: z.array(z.string()),
    mustInclude: z.array(z.string()),
    misconceptions: z.array(z.string()).optional(),
    partialCreditRules: z.record(z.string(), z.number()).optional(),
  }).optional(),
  maxScore: z.number().min(0, 'Max score must be positive'),
  // For code questions, support multi-language configuration
  codeConfigs: z.array(z.object({
    language: z.string(),
    preCode: z.string().optional(),
    exampleInput: z.string().optional(),
    exampleOutput: z.string().optional(),
    testCases: z.array(z.object({
      input: z.string().optional().default(''),
      expectedOutput: z.string().optional().default(''),
      isHidden: z.boolean().optional(),
    })).default([]),
  })).optional(),
  // Deprecated single-language field kept for backward compatibility
  language: z.string().optional(),
}).superRefine((data, ctx) => {
  // Require title for code questions
  if (data.type === QUESTION_TYPES.CODE && (!data.title || data.title.trim().length === 0)) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['title'],
      message: 'Title is required for coding questions',
    })
  }
})

export const assignmentSchema = z.object({
  title: z.string().min(1, 'Title is required'),
  description: z.string().optional(),
  questions: z.array(z.string()).min(1, 'At least one question required').max(5, 'Maximum 5 questions allowed'),
  assignedTo: z.array(z.string()).min(1, 'At least one user must be assigned'),
  duration: z.number().min(1, 'Duration must be at least 1 minute').max(480, 'Duration cannot exceed 8 hours'),
  expiresAt: z.coerce.date().optional(),
})

export const submissionResponseSchema = z.object({
  questionId: z.string(),
  answer: z.string(),
})

export const passwordResetSchema = z.object({
  email: z.string().email('Invalid email address'),
})

export const passwordResetConfirmSchema = z.object({
  token: z.string().min(1, 'Token is required'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
})
