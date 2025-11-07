import dotenv from 'dotenv'
// Load .env.local first; if missing, fallback to .env
const loadedLocal = dotenv.config({ path: '.env.local' })
if (loadedLocal.error) {
  dotenv.config()
}

// Log which env file was loaded
if (loadedLocal.error) {
  console.log('📄 Loading environment from .env')
} else {
  console.log('📄 Loading environment from .env.local')
}

// Verify MONGODB_URI is set
if (!process.env.MONGODB_URI) {
  console.error('❌ ERROR: MONGODB_URI environment variable is not set!')
  console.error('   Please add MONGODB_URI to .env.local or .env file')
  process.exit(1)
}

import connectDB from '../src/lib/db'
import Prompt from '../src/models/Prompt'
import { getDefaultPrompt } from '../src/lib/promptService'

type SeedPrompt = {
  type: Parameters<typeof getDefaultPrompt>[0]
  title: string
  description: string
  variables?: string[]
}

const PROMPTS_TO_SEED: SeedPrompt[] = [
  {
    type: 'question_generation_mcq',
    title: 'Question Generation - MCQ',
    description: 'Generates multiple-choice questions based on JD and tech stack.',
    variables: ['difficulty', 'jdText', 'techStack'],
  },
  {
    type: 'question_generation_short',
    title: 'Question Generation - Short Answer',
    description: 'Generates short-answer questions based on JD and tech stack.',
    variables: ['difficulty', 'jdText', 'techStack'],
  },
  {
    type: 'question_generation_scenario',
    title: 'Question Generation - Scenario',
    description: 'Generates scenario-based questions using JD context.',
    variables: ['difficulty', 'jdText', 'techStack'],
  },
  {
    type: 'question_generation_code',
    title: 'Question Generation - Coding (DSA)',
    description: 'Generates DSA coding questions with function-signature based IO.',
    variables: ['difficulty', 'jdText', 'techStack', 'codeLanguages'],
  },
  {
    type: 'question_generation_audio',
    title: 'Question Generation - Audio',
    description: 'Generates audio response questions for spoken answers.',
    variables: ['difficulty', 'jdText', 'techStack'],
  },
  {
    type: 'grading_prompt',
    title: 'AI Grading Prompt',
    description: 'Grades answers with detailed rationale, suggestions, and insights.',
    variables: ['questionPrompt', 'questionType', 'maxScore', 'keywords', 'mustInclude', 'misconceptions', 'partialCreditRules', 'answer'],
  },
  {
    type: 'overall_feedback_prompt',
    title: 'Overall Submission Feedback',
    description: 'Generates overall feedback summary for a full submission.',
    variables: ['assignmentTitle', 'totalScore', 'maxTotalScore', 'percentage', 'questionSummaries'],
  },
  {
    type: 'ai_interview_technical',
    title: 'AI Interview - Technical',
    description: 'Realtime technical interview assistant prompt.',
    variables: ['questionPrompt'],
  },
  {
    type: 'ai_interview_behavioral',
    title: 'AI Interview - Behavioral',
    description: 'Realtime behavioral interview assistant prompt.',
    variables: ['questionPrompt'],
  },
  {
    type: 'ai_interview_mixed',
    title: 'AI Interview - Mixed',
    description: 'Realtime mixed (technical + behavioral) interview prompt.',
    variables: ['questionPrompt'],
  },
  {
    type: 'ai_interview_feedback',
    title: 'AI Interview - Feedback Generator',
    description: 'Generates interview feedback and evaluation scores from transcript.',
    variables: ['interviewType', 'duration', 'transcript'],
  },
]

async function seedPrompts() {
  console.log('🌱 Seeding prompts...')
  console.log(`📊 Database: ai_assessment (from db.ts configuration)`)
  console.log(`🔗 Connection: ${process.env.MONGODB_URI?.replace(/:\/\/[^:]+:[^@]+@/, '://***:***@') || 'not set'}`)

  await connectDB()

  let created = 0
  let skipped = 0

  for (const p of PROMPTS_TO_SEED) {
    const existing = await Prompt.findOne({ type: p.type })
    if (existing) {
      skipped++
      continue
    }

    const promptText = getDefaultPrompt(p.type)

    await Prompt.create({
      type: p.type,
      title: p.title,
      description: p.description,
      prompt: promptText,
      variables: p.variables || [],
      isActive: true,
      version: 1,
    })
    created++
  }

  console.log('✅ Prompt seeding complete')
  console.log(`📊 Created: ${created}, Skipped (already exists): ${skipped}`)
}

seedPrompts()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('Failed to seed prompts:', err)
    process.exit(1)
  })


