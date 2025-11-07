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
import { getDefaultPrompt, PromptType } from '../src/lib/promptService'

async function verifyPrompts() {
  console.log('🔍 Verifying prompts match between code and database...\n')
  console.log(`📊 Database: ai_assessment (from db.ts configuration)`)
  console.log(`🔗 Connection: ${process.env.MONGODB_URI?.replace(/:\/\/[^:]+:[^@]+@/, '://***:***@') || 'not set'}\n`)

  await connectDB()

  const promptTypes: PromptType[] = [
    'question_generation_mcq',
    'question_generation_short',
    'question_generation_scenario',
    'question_generation_code',
    'question_generation_audio',
    'grading_prompt',
    'overall_feedback_prompt',
    'ai_interview_technical',
    'ai_interview_behavioral',
    'ai_interview_mixed',
    'ai_interview_feedback',
  ]

  let matches = 0
  let mismatches = 0
  let missing = 0

  for (const type of promptTypes) {
    const dbPrompt = await Prompt.findOne({ type })
    const codePrompt = getDefaultPrompt(type)

    if (!dbPrompt) {
      console.log(`❌ MISSING: ${type}`)
      missing++
      continue
    }

    // Normalize whitespace for comparison
    const dbNormalized = dbPrompt.prompt.trim().replace(/\s+/g, ' ')
    const codeNormalized = codePrompt.trim().replace(/\s+/g, ' ')

    if (dbNormalized === codeNormalized) {
      console.log(`✅ MATCH: ${type}`)
      matches++
    } else {
      console.log(`❌ MISMATCH: ${type}`)
      console.log(`   DB length: ${dbPrompt.prompt.length}, Code length: ${codePrompt.length}`)
      mismatches++
    }
  }

  console.log('\n📊 Summary:')
  console.log(`   ✅ Matches: ${matches}`)
  console.log(`   ❌ Mismatches: ${mismatches}`)
  console.log(`   ⚠️  Missing: ${missing}`)

  if (mismatches === 0 && missing === 0) {
    console.log('\n🎉 All prompts are in sync!')
    process.exit(0)
  } else {
    console.log('\n⚠️  Run `npm run seed:prompts` to update prompts.')
    process.exit(1)
  }
}

verifyPrompts().catch((err) => {
  console.error('Failed to verify prompts:', err)
  process.exit(1)
})

