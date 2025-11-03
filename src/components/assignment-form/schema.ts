import { z } from 'zod'

export const assignmentSchema = z.object({
  title: z.string().min(1, 'Title is required'),
  description: z.string().optional(),
  questions: z.array(z.string()).max(5, 'Maximum 5 questions allowed').optional(),
  assignedTo: z.array(z.string()).optional(),
  duration: z
    .number()
    .min(1, 'Duration must be at least 1 minute')
    .max(480, 'Duration cannot exceed 8 hours'),
  expiresAt: z.date().optional(),
}).superRefine((data, ctx) => {
  if (data.expiresAt) {
    const now = new Date()
    if (data.expiresAt.getTime() < now.getTime()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['expiresAt'],
        message: 'Expiry must be in the future',
      })
    }
  }
})

export type AssignmentFormData = z.infer<typeof assignmentSchema>


