import { z } from 'zod'

export const questionSchema = z.object({
  title: z.string().optional(),
  prompt: z.string().min(1, 'Prompt is required'),
  type: z.enum(['mcq', 'short', 'scenario', 'code', 'audio', 'ai-interview']),
  maxScore: z.number().min(0, 'Max score must be >= 0'),
  language: z.string().optional(),
  answerKey: z.string().optional(),
  jdText: z.string().optional(),
  codeConfigs: z
    .array(
      z.object({
        language: z.string(),
        preCode: z.string().optional(),
        exampleInput: z.string().optional(),
        exampleOutput: z.string().optional(),
        testCases: z
          .array(
            z.object({
              input: z.string().optional(),
              expectedOutput: z.string().optional(),
              isHidden: z.boolean().optional(),
            }),
          )
          .optional(),
      }),
    )
    .optional(),
})

export type QuestionFormData = z.infer<typeof questionSchema>


