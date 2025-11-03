import dotenv from 'dotenv'
// Load .env.local first; if missing, fallback to .env
const loadedLocal = dotenv.config({ path: '.env.local' })
if (loadedLocal.error) {
  dotenv.config()
}

import connectDB from '../src/lib/db'
import User from '../src/models/User'
import Question from '../src/models/Question'
import Assignment from '../src/models/Assignment'
import { ROLES, QUESTION_TYPES, JUDGE0_LANGUAGES } from '../src/utils/constants'

async function seedDatabase() {
  try {
    console.log('🌱 Starting database seed...')
    
    await connectDB()
    console.log('✅ Connected to database')

    // Clear existing data
    await User.deleteMany({})
    await Question.deleteMany({})
    await Assignment.deleteMany({})
    console.log('🧹 Cleared existing data')

    // Create admin user
    const adminUser = new User({
      name: 'Admin User',
      email: 'admin@assessment.com',
      password: 'admin123', // This will be hashed by the pre-save hook
      role: ROLES.ADMIN,
    })
    await adminUser.save()
    console.log('👤 Created admin user: admin@assessment.com / admin123')

    // Create HR user
    const hrUser = new User({
      name: 'HR Manager',
      email: 'hr@assessment.com',
      password: 'hr1234',
      role: ROLES.HR,
    })
    await hrUser.save()
    console.log('👤 Created HR user: hr@assessment.com / hr1234')

    // Create test users
    const testUsers = [
      {
        name: 'John Doe',
        email: 'john@example.com',
        password: 'user1234',
        role: ROLES.USER,
      },
      {
        name: 'Jane Smith',
        email: 'jane@example.com',
        password: 'user123',
        role: ROLES.USER,
      },
      {
        name: 'Bob Johnson',
        email: 'bob@example.com',
        password: 'user123',
        role: ROLES.USER,
      },
    ]

    const createdUsers = []
    for (const userData of testUsers) {
      const user = new User(userData)
      await user.save()
      createdUsers.push(user)
    }
    console.log(`👥 Created ${testUsers.length} test users`)

    // Create sample questions
    const questions = [
      // MCQ Question
      {
        prompt: 'What is the primary purpose of version control systems like Git?',
        type: QUESTION_TYPES.MCQ,
        options: [
          'To store backup copies of files',
          'To track changes in code over time and enable collaboration',
          'To compile source code into executable programs',
          'To manage database connections'
        ],
        answerKey: 'To track changes in code over time and enable collaboration',
        maxScore: 5,
        rubric: {
          keywords: ['version control', 'track changes', 'collaboration', 'git'],
          mustInclude: ['track changes', 'collaboration'],
          misconceptions: ['backup', 'compilation', 'database'],
        },
        createdBy: adminUser._id,
      },
      // Short Answer Question
      {
        prompt: 'Explain the difference between synchronous and asynchronous programming. Provide a brief example of each.',
        type: QUESTION_TYPES.SHORT,
        maxScore: 10,
        rubric: {
          keywords: ['synchronous', 'asynchronous', 'blocking', 'non-blocking', 'callback', 'promise'],
          mustInclude: ['synchronous', 'asynchronous', 'example'],
          misconceptions: ['same thing', 'only about speed'],
        },
        createdBy: adminUser._id,
      },
      // Scenario Question
      {
        prompt: 'You are working on a team project where multiple developers are contributing to the same codebase. One developer accidentally commits sensitive information (API keys) to the repository. Describe the steps you would take to address this security issue and prevent it from happening again.',
        type: QUESTION_TYPES.SCENARIO,
        maxScore: 15,
        rubric: {
          keywords: ['security', 'API keys', 'git history', 'revoke', 'prevention', 'team process'],
          mustInclude: ['remove from history', 'revoke keys', 'prevention measures'],
          misconceptions: ['just delete the file', 'ignore the issue'],
        },
        createdBy: adminUser._id,
      },
      // Multi-language Code Question
      {
        prompt: 'Write a function that takes an array of integers and returns the two numbers that add up to a given target sum. If no such pair exists, return null.',
        type: QUESTION_TYPES.CODE,
        maxScore: 20,
        rubric: {
          keywords: ['hash map', 'hash table', 'complement', 'O(n)', 'efficient solution'],
          mustInclude: ['hash map or efficient solution'],
          misconceptions: ['O(n²) brute force only', 'sorting required'],
        },
        codeConfigs: [
          {
            language: 'javascript',
            preCode: `function twoSum(nums, target) {
    // Your implementation here
}`,
            exampleInput: `nums = [2, 7, 11, 15]
target = 9`,
            exampleOutput: `[0, 1]`,
            testCases: [
              { input: `nums = [2, 7, 11, 15], target = 9`, expectedOutput: `[0, 1]`, isHidden: false },
              { input: `nums = [3, 2, 4], target = 6`, expectedOutput: `[1, 2]`, isHidden: false },
              { input: `nums = [3, 3], target = 6`, expectedOutput: `[0, 1]`, isHidden: true },
            ],
          },
          {
            language: 'python',
            preCode: `def two_sum(nums, target):
    # Your implementation here
    pass`,
            exampleInput: `nums = [2, 7, 11, 15]
target = 9`,
            exampleOutput: `[0, 1]`,
            testCases: [
              { input: `nums = [2, 7, 11, 15], target = 9`, expectedOutput: `[0, 1]`, isHidden: false },
              { input: `nums = [3, 2, 4], target = 6`, expectedOutput: `[1, 2]`, isHidden: false },
              { input: `nums = [3, 3], target = 6`, expectedOutput: `[0, 1]`, isHidden: true },
            ],
          },
        ],
        answerKey: JSON.stringify({
          javascript: `function twoSum(nums, target) {
    const map = new Map();
    for (let i = 0; i < nums.length; i++) {
        const complement = target - nums[i];
        if (map.has(complement)) {
            return [map.get(complement), i];
        }
        map.set(nums[i], i);
    }
    return null;
}`,
          python: `def two_sum(nums, target):
    hash_map = {}
    for i, num in enumerate(nums):
        complement = target - num
        if complement in hash_map:
            return [hash_map[complement], i]
        hash_map[num] = i
    return None`
        }),
        createdBy: adminUser._id,
      },
      // Audio Question
      {
        prompt: 'Record a 2-minute explanation of how you would approach debugging a performance issue in a web application. Include specific tools and techniques you would use.',
        type: QUESTION_TYPES.AUDIO,
        maxScore: 12,
        rubric: {
          keywords: ['profiling', 'browser dev tools', 'performance', 'bottlenecks', 'optimization'],
          mustInclude: ['profiling tools', 'browser dev tools', 'specific techniques'],
          misconceptions: ['just guess', 'no systematic approach'],
        },
        createdBy: adminUser._id,
      },
    ]

    const createdQuestions = []
    for (const questionData of questions) {
      const question = new Question(questionData)
      await question.save()
      createdQuestions.push(question)
    }
    console.log(`❓ Created ${questions.length} sample questions`)

    // Create sample assignment
    const assignment = new Assignment({
      title: 'Full-Stack Developer Assessment',
      description: 'A comprehensive assessment covering various aspects of full-stack development including version control, programming concepts, security awareness, coding skills, and communication.',
      questions: createdQuestions.map(q => q._id),
      assignedTo: createdUsers.map(u => u._id),
      duration: 120, // 2 hours
      status: 'draft',
      createdBy: adminUser._id,
    })
    await assignment.save()
    console.log('📝 Created sample assignment')

    // Create another assignment with fewer questions
    const quickAssignment = new Assignment({
      title: 'Quick Technical Interview',
      description: 'A shorter assessment focusing on core programming concepts.',
      questions: createdQuestions.slice(0, 3).map(q => q._id), // First 3 questions
      assignedTo: createdUsers.slice(0, 2).map(u => u._id), // First 2 users
      duration: 60, // 1 hour
      status: 'active',
      createdBy: adminUser._id,
    })
    await quickAssignment.save()
    console.log('📝 Created quick assignment')

    console.log('\n🎉 Database seeded successfully!')
    console.log('\n📋 Summary:')
    console.log(`- Admin user: admin@assessment.com / admin123`)
    console.log(`- HR user: hr@assessment.com / hr1234`)
    console.log(`- Test users: john@example.com, jane@example.com, bob@example.com / user123`)
    console.log(`- Questions: ${createdQuestions.length} (MCQ, Short Answer, Scenario, Code, Audio)`) 
    console.log(`- Assignments: 2 (1 draft, 1 active)`) 

  } catch (error) {
    console.error('❌ Error seeding database:', error)
    process.exit(1)
  } finally {
    process.exit(0)
  }
}

// Run the seed function
seedDatabase()
