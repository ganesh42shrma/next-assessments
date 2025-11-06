export const ROLES = {
  SUPERADMIN: 'superadmin',
  ADMIN: 'admin',
  HR: 'hr',
  USER: 'user',
} as const

export const QUESTION_TYPES = {
  MCQ: 'mcq',
  SHORT: 'short',
  SCENARIO: 'scenario',
  CODE: 'code',
  AUDIO: 'audio',
  AI_INTERVIEW: 'ai-interview',
} as const

export const ASSIGNMENT_STATUS = {
  DRAFT: 'draft',
  ACTIVE: 'active',
  COMPLETED: 'completed',
} as const

export const JUDGE0_LANGUAGES = {
  C: 50,
  PYTHON: 71,
  JAVASCRIPT: 63,
  JAVA: 62,
  CPP: 54,
  CSHARP: 51,
  PHP: 68,
  RUBY: 72,
  GO: 60,
  RUST: 73,
  SWIFT: 83,
} as const

export const AI_FEEDBACK_CORRECTNESS = {
  CORRECT: 'Correct',
  PARTIALLY_CORRECT: 'Partially Correct',
  INCORRECT: 'Incorrect',
} as const

export const PAGINATION = {
  DEFAULT_PAGE_SIZE: 10,
  MAX_PAGE_SIZE: 100,
} as const

export const ASSESSMENT = {
  MAX_QUESTIONS_PER_ASSIGNMENT: 5,
  AUTO_SAVE_INTERVAL: 10000, // 10 seconds
  MIN_DURATION_MINUTES: 1,
  MAX_DURATION_MINUTES: 480, // 8 hours
} as const
