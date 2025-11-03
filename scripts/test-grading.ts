import 'dotenv/config'
import connectDB from '../src/lib/db'
import Submission from '../src/models/Submission'
import { gradeSubmission } from '../src/lib/gradingService'

async function testGrading() {
  try {
    console.log('🧪 Testing grading pipeline...')
    
    await connectDB()
    console.log('✅ Connected to database')

    // Find a submitted submission that hasn't been graded
    const submission = await Submission.findOne({ submittedAt: { $exists: true }, feedbackGenerated: false })
      .sort({ submittedAt: -1 })

    if (!submission) {
      console.log('⚠️  No ungraded submissions found')
      console.log('💡 Submit an assessment first, then run this script')
      process.exit(0)
    }

    console.log(`\n📝 Found submission: ${submission._id}`)
    console.log(`   User: ${submission.user}`)
    console.log(`   Assignment: ${submission.assignment}`)
    console.log(`   Responses: ${submission.responses.length}`)

    console.log('\n⚙️  Starting grading...')
    const result = await gradeSubmission(submission._id.toString())

    console.log('\n✅ Grading completed!')
    console.log(`   Total Score: ${result.totalScore}/${result.maxTotalScore}`)
    console.log(`   Percentage: ${result.percentage}%`)

    console.log('\n📊 Question breakdown:')
    result.submission.responses.forEach((response: any, index: number) => {
      console.log(`   Q${index + 1}: ${response.score} points`)
      if (response.aiFeedback) {
        console.log(`      - Correctness: ${response.aiFeedback.correctness}`)
        console.log(`      - Rationale: ${response.aiFeedback.rationale.substring(0, 100)}...`)
      }
      if (response.judge0Result) {
        console.log(`      - Judge0: ${response.judge0Result.status.description}`)
      }
    })

    console.log('\n🎉 Test completed successfully!')
  } catch (error) {
    console.error('❌ Error during testing:', error)
    process.exit(1)
  } finally {
    process.exit(0)
  }
}

testGrading()

