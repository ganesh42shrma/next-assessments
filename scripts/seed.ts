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
import User from '../src/models/User'
import Organization from '../src/models/Organization'
import Question from '../src/models/Question'
import Assignment from '../src/models/Assignment'
import { ROLES, QUESTION_TYPES } from '../src/utils/constants'
import PromptModel from '../src/models/Prompt'
import { getDefaultPrompt } from '../src/lib/promptService'

async function seedDatabase() {
  try {
    console.log('🌱 Starting database seed with multi-tenancy...')
    console.log(`📊 Database: ai_assessment (from db.ts configuration)`)
    console.log(`🔗 Connection: ${process.env.MONGODB_URI?.replace(/:\/\/[^:]+:[^@]+@/, '://***:***@') || 'not set'}`)
    
    await connectDB()
    console.log('✅ Connected to database')

    // Clear existing data
    await User.deleteMany({})
    await Organization.deleteMany({})
    await Question.deleteMany({})
    await Assignment.deleteMany({})
    await PromptModel.deleteMany({})
    console.log('🧹 Cleared existing data')

    // ============================================
    // 1. CREATE SUPER ADMIN
    // ============================================
    const superAdmin = new User({
      name: 'Super Admin',
      email: 'superadmin@machinehack.com',
      password: 'superadmin123',
      role: ROLES.SUPERADMIN,
      emailVerified: true,
      // No organization for superadmin
    })
    await superAdmin.save()
    console.log('👑 Created super admin: superadmin@machinehack.com / superadmin123')

    // ============================================
    // 2. CREATE ORGANIZATION 1: TechCorp
    // ============================================
    console.log('\n📦 Creating Organization 1: TechCorp...')
    
    // Create TechCorp organization first (with superadmin as temporary owner)
    const techCorp = new Organization({
      name: 'TechCorp',
      slug: 'techcorp',
      domain: 'techcorp.com',
      owner: superAdmin._id, // Temporary owner, will update below
      members: [],
      isActive: true,
      settings: {
        primaryColor: '#3B82F6',
        allowUserRegistration: false,
      },
      subscription: {
        plan: 'professional',
        status: 'active',
      },
    })
    await techCorp.save()

    // Seed default prompts for TechCorp
    const techCorpPromptTypes = [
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
    ] as const

    for (const type of techCorpPromptTypes) {
      await PromptModel.create({
        type,
        title: type.replace(/_/g, ' ').replace(/\b\w/g, (m) => m.toUpperCase()),
        description: `Seeded default ${type} prompt for TechCorp`,
        prompt: getDefaultPrompt(type as any, { jdText: 'Seed JD', difficulty: 'medium', techStack: ['node', 'react'], codeLanguages: ['javascript', 'python'] }),
        variables: [],
        organization: techCorp._id,
        isActive: true,
        version: 1,
        updatedBy: superAdmin._id,
      })
    }

    // Create admin for TechCorp with organization already set
    const techCorpAdmin = new User({
      name: 'TechCorp Admin',
      email: 'admin@techcorp.com',
      password: 'admin123',
      role: ROLES.ADMIN,
      emailVerified: true,
      organization: techCorp._id,
      organizations: [techCorp._id],
    })
    await techCorpAdmin.save()

    // Update organization with actual owner and members
    techCorp.owner = techCorpAdmin._id
    techCorp.members = [techCorpAdmin._id]
    await techCorp.save()
    console.log('✅ Created TechCorp organization')
    console.log('   Admin: admin@techcorp.com / admin123')

    // Create HR for TechCorp
    const techCorpHR = new User({
      name: 'TechCorp HR Manager',
      email: 'hr@techcorp.com',
      password: 'hr1234',
      role: ROLES.HR,
      emailVerified: true,
      organization: techCorp._id,
      organizations: [techCorp._id],
    })
    await techCorpHR.save()
    techCorp.members.push(techCorpHR._id)
    await techCorp.save()
    console.log('   HR: hr@techcorp.com / hr1234')

    // Create test users for TechCorp
    const techCorpUsers = [
      {
        name: 'Alice Johnson',
        email: 'alice@techcorp.com',
        password: 'user123',
        role: ROLES.USER,
        emailVerified: true,
      },
      {
        name: 'Bob Smith',
        email: 'bob@techcorp.com',
        password: 'user123',
        role: ROLES.USER,
        emailVerified: true,
      },
      {
        name: 'Charlie Brown',
        email: 'charlie@techcorp.com',
        password: 'user123',
        role: ROLES.USER,
        emailVerified: true,
      },
    ]

    const createdTechCorpUsers = [] as any[]
    for (const userData of techCorpUsers) {
      const user = new User({
        ...userData,
        organization: techCorp._id,
        organizations: [techCorp._id],
      })
      await user.save()
      createdTechCorpUsers.push(user)
      techCorp.members.push(user._id)
    }
    await techCorp.save()
    console.log(`   Users: ${techCorpUsers.length} candidates created`)

    // Create questions for TechCorp
    const techCorpQuestions = [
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
        createdBy: techCorpAdmin._id,
        organization: techCorp._id,
      },
      {
        prompt: 'Explain the difference between synchronous and asynchronous programming. Provide a brief example of each.',
        type: QUESTION_TYPES.SHORT,
        maxScore: 10,
        rubric: {
          keywords: ['synchronous', 'asynchronous', 'blocking', 'non-blocking', 'callback', 'promise'],
          mustInclude: ['synchronous', 'asynchronous', 'example'],
          misconceptions: ['same thing', 'only about speed'],
        },
        createdBy: techCorpAdmin._id,
        organization: techCorp._id,
      },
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
        createdBy: techCorpAdmin._id,
        organization: techCorp._id,
      },
    ]

    const createdTechCorpQuestions = [] as any[]
    for (const questionData of techCorpQuestions) {
      const question = new Question(questionData)
      await question.save()
      createdTechCorpQuestions.push(question)
    }
    console.log(`   Questions: ${techCorpQuestions.length} created`)

    // Create assignment for TechCorp
    const techCorpAssignment = new Assignment({
      title: 'TechCorp Full-Stack Developer Assessment',
      description: 'A comprehensive assessment covering version control, programming concepts, and coding skills.',
      questions: createdTechCorpQuestions.map(q => q._id),
      assignedTo: createdTechCorpUsers.map(u => u._id),
      duration: 120,
      status: 'active',
      createdBy: techCorpAdmin._id,
      organization: techCorp._id,
    })
    await techCorpAssignment.save()
    console.log('   Assignment: 1 active assignment created')

    // ============================================
    // 3. CREATE ORGANIZATION 2: DataSolutions
    // ============================================
    console.log('\n📦 Creating Organization 2: DataSolutions...')
    
    // Create DataSolutions organization first (with superadmin as temporary owner)
    const dataSolutions = new Organization({
      name: 'DataSolutions',
      slug: 'datasolutions',
      domain: 'datasolutions.com',
      owner: superAdmin._id, // Temporary owner, will update below
      members: [],
      isActive: true,
      settings: {
        primaryColor: '#10B981',
        allowUserRegistration: false,
      },
      subscription: {
        plan: 'enterprise',
        status: 'active',
      },
    })
    await dataSolutions.save()

    // Create admin for DataSolutions with organization already set
    const dataSolutionsAdmin = new User({
      name: 'DataSolutions Admin',
      email: 'admin@datasolutions.com',
      password: 'admin123',
      role: ROLES.ADMIN,
      emailVerified: true,
      organization: dataSolutions._id,
      organizations: [dataSolutions._id],
    })
    await dataSolutionsAdmin.save()

    // Update organization with actual owner and members
    dataSolutions.owner = dataSolutionsAdmin._id
    dataSolutions.members = [dataSolutionsAdmin._id]
    await dataSolutions.save()
    console.log('✅ Created DataSolutions organization')
    console.log('   Admin: admin@datasolutions.com / admin123')

    // Create HR for DataSolutions
    const dataSolutionsHR = new User({
      name: 'DataSolutions HR Manager',
      email: 'hr@datasolutions.com',
      password: 'hr1234',
      role: ROLES.HR,
      emailVerified: true,
      organization: dataSolutions._id,
      organizations: [dataSolutions._id],
    })
    await dataSolutionsHR.save()
    dataSolutions.members.push(dataSolutionsHR._id)
    await dataSolutions.save()
    console.log('   HR: hr@datasolutions.com / hr1234')

    // Create test users for DataSolutions
    const dataSolutionsUsers = [
      {
        name: 'David Wilson',
        email: 'david@datasolutions.com',
        password: 'user123',
        role: ROLES.USER,
        emailVerified: true,
      },
      {
        name: 'Emma Davis',
        email: 'emma@datasolutions.com',
        password: 'user123',
        role: ROLES.USER,
        emailVerified: true,
      },
    ]

    const createdDataSolutionsUsers = [] as any[]
    for (const userData of dataSolutionsUsers) {
      const user = new User({
        ...userData,
        organization: dataSolutions._id,
        organizations: [dataSolutions._id],
      })
      await user.save()
      createdDataSolutionsUsers.push(user)
      dataSolutions.members.push(user._id)
    }
    await dataSolutions.save()
    console.log(`   Users: ${dataSolutionsUsers.length} candidates created`)

    // Create questions for DataSolutions
    const dataSolutionsQuestions = [
      {
        prompt: 'You are working on a team project where multiple developers are contributing to the same codebase. One developer accidentally commits sensitive information (API keys) to the repository. Describe the steps you would take to address this security issue and prevent it from happening again.',
        type: QUESTION_TYPES.SCENARIO,
        maxScore: 15,
        rubric: {
          keywords: ['security', 'API keys', 'git history', 'revoke', 'prevention', 'team process'],
          mustInclude: ['remove from history', 'revoke keys', 'prevention measures'],
          misconceptions: ['just delete the file', 'ignore the issue'],
        },
        createdBy: dataSolutionsAdmin._id,
        organization: dataSolutions._id,
      },
      {
        prompt: 'Record a 2-minute explanation of how you would approach debugging a performance issue in a web application. Include specific tools and techniques you would use.',
        type: QUESTION_TYPES.AUDIO,
        maxScore: 12,
        rubric: {
          keywords: ['profiling', 'browser dev tools', 'performance', 'bottlenecks', 'optimization'],
          mustInclude: ['profiling tools', 'browser dev tools', 'specific techniques'],
        },
        createdBy: dataSolutionsAdmin._id,
        organization: dataSolutions._id,
      },
      {
        prompt: 'Explain the concept of database indexing. Why is it important, and what are the trade-offs?',
        type: QUESTION_TYPES.SHORT,
        maxScore: 10,
        rubric: {
          keywords: ['index', 'query performance', 'B-tree', 'trade-off', 'storage', 'write performance'],
          mustInclude: ['performance improvement', 'trade-offs'],
          misconceptions: ['always faster', 'no downsides'],
        },
        createdBy: dataSolutionsAdmin._id,
        organization: dataSolutions._id,
      },
    ]

    const createdDataSolutionsQuestions = [] as any[]
    for (const questionData of dataSolutionsQuestions) {
      const question = new Question(questionData)
      await question.save()
      createdDataSolutionsQuestions.push(question)
    }
    console.log(`   Questions: ${dataSolutionsQuestions.length} created`)

    // Create assignment for DataSolutions
    const dataSolutionsAssignment = new Assignment({
      title: 'DataSolutions Technical Assessment',
      description: 'Assessment focusing on security awareness, debugging skills, and database knowledge.',
      questions: createdDataSolutionsQuestions.map(q => q._id),
      assignedTo: createdDataSolutionsUsers.map(u => u._id),
      duration: 90,
      status: 'draft',
      createdBy: dataSolutionsAdmin._id,
      organization: dataSolutions._id,
    })
    await dataSolutionsAssignment.save()
    console.log('   Assignment: 1 draft assignment created')

    // ============================================
    // SUMMARY
    // ============================================
    console.log('\n🎉 Database seeded successfully!')
    console.log('\n📋 Summary:')
    console.log('\n👑 Super Admin:')
    console.log('   - superadmin@machinehack.com / superadmin123')
    console.log('\n🏢 Organization 1: TechCorp')
    console.log('   - Admin: admin@techcorp.com / admin123')
    console.log('   - HR: hr@techcorp.com / hr1234')
    console.log('   - Users: alice@techcorp.com, bob@techcorp.com, charlie@techcorp.com / user123')
    console.log('   - Questions: 3 (MCQ, Short Answer, Code)')
    console.log('   - Assignments: 1 active')
    console.log('   - Prompts: seeded defaults for all types (org-specific)')
    console.log('\n🏢 Organization 2: DataSolutions')
    console.log('   - Admin: admin@datasolutions.com / admin123')
    console.log('   - HR: hr@datasolutions.com / hr1234')
    console.log('   - Users: david@datasolutions.com, emma@datasolutions.com / user123')
    console.log('   - Questions: 3 (Scenario, Audio, Short Answer)')
    console.log('   - Assignments: 1 draft')
    console.log('\n✨ All data is properly isolated by organization!')

  } catch (error) {
    console.error('❌ Error seeding database:', error)
    process.exit(1)
  } finally {
    process.exit(0)
  }
}

// Run the seed function
seedDatabase()
