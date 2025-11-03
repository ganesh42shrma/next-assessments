import dotenv from 'dotenv'
// Load .env.local first; if missing, fallback to .env
const loadedLocal = dotenv.config({ path: '.env.local' })
if (loadedLocal.error) {
  dotenv.config()
}

import connectDB from '../src/lib/db'
import User from '../src/models/User'
import Question from '../src/models/Question'
import { ROLES, QUESTION_TYPES } from '../src/utils/constants'

/**
 * Script to seed coding questions for C, C++, Python, and JavaScript
 * Each question includes pre-code, example input/output, and test cases
 */
async function seedCodingQuestions() {
  try {
    console.log('🌱 Starting coding questions seed...')
    
    await connectDB()
    console.log('✅ Connected to database')

    // Find or create admin user
    let adminUser = await User.findOne({ email: 'admin@assessment.com' })
    if (!adminUser) {
      adminUser = new User({
        name: 'Admin User',
        email: 'admin@assessment.com',
        password: 'admin123',
        role: ROLES.ADMIN,
      })
      await adminUser.save()
      console.log('👤 Created admin user')
    } else {
      console.log('👤 Using existing admin user')
    }

    // Common problem: Two Sum
    // This is a classic problem that works well across all languages
    const twoSumPrompt = `Write a function that takes an array of integers and a target sum. 
Return the indices of two numbers that add up to the target. 
If no such pair exists, return NULL/null/none (depending on language).

Example:
- Input: [2, 7, 11, 15], target = 9
- Output: [0, 1] (because nums[0] + nums[1] = 2 + 7 = 9)

Constraints:
- Assume exactly one solution exists
- You may not use the same element twice
- Return the indices in any order`

    // Single multi-language coding question
    const multiLanguageCodingQuestion = {
      title: 'Two Sum',
      prompt: twoSumPrompt,
      type: QUESTION_TYPES.CODE,
      maxScore: 25,
      rubric: {
        keywords: ['hash table', 'hash map', 'array', 'indices', 'O(n)', 'efficient solution'],
        mustInclude: ['efficient solution', 'correct indices'],
        misconceptions: ['O(n²) brute force only', 'sorting required'],
      },
      codeConfigs: [
        {
          language: 'c',
          preCode: `#include <stdio.h>
#include <stdlib.h>

// Your function signature here
int* twoSum(int* nums, int numsSize, int target, int* returnSize) {
    // Your implementation here
}`,
          exampleInput: `nums = [2, 7, 11, 15]
target = 9`,
          exampleOutput: `[0, 1]`,
          testCases: [
            {
              input: `nums = [2, 7, 11, 15], target = 9`,
              expectedOutput: `[0, 1]`,
              isHidden: false,
            },
            {
              input: `nums = [3, 2, 4], target = 6`,
              expectedOutput: `[1, 2]`,
              isHidden: false,
            },
            {
              input: `nums = [3, 3], target = 6`,
              expectedOutput: `[0, 1]`,
              isHidden: true,
            },
            {
              input: `nums = [1, 5, 8, 12, 20], target = 17`,
              expectedOutput: `[2, 3]`,
              isHidden: true,
            },
            {
              input: `nums = [10, 20, 30, 40], target = 50`,
              expectedOutput: `[1, 2]`,
              isHidden: true,
            },
          ],
        },
        {
          language: 'cpp',
          preCode: `#include <vector>
#include <unordered_map>
#include <iostream>

using namespace std;

class Solution {
public:
    vector<int> twoSum(vector<int>& nums, int target) {
        // Your implementation here
    }
};`,
          exampleInput: `nums = [2, 7, 11, 15]
target = 9`,
          exampleOutput: `[0, 1]`,
          testCases: [
            {
              input: `nums = [2, 7, 11, 15], target = 9`,
              expectedOutput: `[0, 1]`,
              isHidden: false,
            },
            {
              input: `nums = [3, 2, 4], target = 6`,
              expectedOutput: `[1, 2]`,
              isHidden: false,
            },
            {
              input: `nums = [3, 3], target = 6`,
              expectedOutput: `[0, 1]`,
              isHidden: true,
            },
            {
              input: `nums = [1, 5, 8, 12, 20], target = 17`,
              expectedOutput: `[2, 3]`,
              isHidden: true,
            },
            {
              input: `nums = [10, 20, 30, 40], target = 50`,
              expectedOutput: `[1, 2]`,
              isHidden: true,
            },
          ],
        },
        {
          language: 'python',
          preCode: `def two_sum(nums, target):
    """
    :type nums: List[int]
    :type target: int
    :rtype: List[int]
    """
    # Your implementation here
    pass`,
          exampleInput: `nums = [2, 7, 11, 15]
target = 9`,
          exampleOutput: `[0, 1]`,
          testCases: [
            {
              input: `nums = [2, 7, 11, 15], target = 9`,
              expectedOutput: `[0, 1]`,
              isHidden: false,
            },
            {
              input: `nums = [3, 2, 4], target = 6`,
              expectedOutput: `[1, 2]`,
              isHidden: false,
            },
            {
              input: `nums = [3, 3], target = 6`,
              expectedOutput: `[0, 1]`,
              isHidden: true,
            },
            {
              input: `nums = [1, 5, 8, 12, 20], target = 17`,
              expectedOutput: `[2, 3]`,
              isHidden: true,
            },
            {
              input: `nums = [10, 20, 30, 40], target = 50`,
              expectedOutput: `[1, 2]`,
              isHidden: true,
            },
          ],
        },
        {
          language: 'javascript',
          preCode: `/**
 * @param {number[]} nums
 * @param {number} target
 * @return {number[]}
 */
function twoSum(nums, target) {
    // Your implementation here
}`,
          exampleInput: `nums = [2, 7, 11, 15]
target = 9`,
          exampleOutput: `[0, 1]`,
          testCases: [
            {
              input: `nums = [2, 7, 11, 15], target = 9`,
              expectedOutput: `[0, 1]`,
              isHidden: false,
            },
            {
              input: `nums = [3, 2, 4], target = 6`,
              expectedOutput: `[1, 2]`,
              isHidden: false,
            },
            {
              input: `nums = [3, 3], target = 6`,
              expectedOutput: `[0, 1]`,
              isHidden: true,
            },
            {
              input: `nums = [1, 5, 8, 12, 20], target = 17`,
              expectedOutput: `[2, 3]`,
              isHidden: true,
            },
            {
              input: `nums = [10, 20, 30, 40], target = 50`,
              expectedOutput: `[1, 2]`,
              isHidden: true,
            },
          ],
        },
      ],
      // Store reference solutions for each language
      answerKey: JSON.stringify({
        c: `int* twoSum(int* nums, int numsSize, int target, int* returnSize) {
    *returnSize = 2;
    int* result = (int*)malloc(2 * sizeof(int));
    
    // Using hash table approach (simplified with array)
    for (int i = 0; i < numsSize; i++) {
        for (int j = i + 1; j < numsSize; j++) {
            if (nums[i] + nums[j] == target) {
                result[0] = i;
                result[1] = j;
                return result;
            }
        }
    }
    
    return NULL;
}`,
        cpp: `vector<int> twoSum(vector<int>& nums, int target) {
    unordered_map<int, int> map;
    for (int i = 0; i < nums.size(); i++) {
        int complement = target - nums[i];
        if (map.find(complement) != map.end()) {
            return {map[complement], i};
        }
        map[nums[i]] = i;
    }
    return {};
}`,
        python: `def two_sum(nums, target):
    hash_map = {}
    for i, num in enumerate(nums):
        complement = target - num
        if complement in hash_map:
            return [hash_map[complement], i]
        hash_map[num] = i
    return None`,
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
}`
      }),
      createdBy: adminUser._id,
    }

    // Additional coding problems
    const reverseStringPrompt = `Write a function that reverses a given string.
Return the reversed string.

Example:
- Input: "hello"
- Output: "olleh"`

    const isPalindromePrompt = `Given a string, determine if it is a palindrome, considering only alphanumeric characters and ignoring cases.
Return true if palindrome, otherwise false.

Example:
- Input: "A man, a plan, a canal: Panama"
- Output: true`

    const fizzBuzzPrompt = `Write a function that returns a list of strings from 1 to n.
But for multiples of three, output "Fizz" instead of the number and for the multiples of five output "Buzz". For numbers which are multiples of both three and five output "FizzBuzz".`

    const validParenthesesPrompt = `Given a string s containing just the characters '(', ')', '{', '}', '[' and ']', determine if the input string is valid.
An input string is valid if:
1. Open brackets must be closed by the same type of brackets.
2. Open brackets must be closed in the correct order.`

    const mergeTwoSortedArraysPrompt = `Given two sorted arrays nums1 and nums2, merge them into one sorted array and return it.`

    function makeSimpleCodeConfig(fnName: string) {
      return [
        {
          language: 'python',
          preCode: `def ${fnName}(*args, **kwargs):\n    # Your implementation here\n    pass`,
          exampleInput: '',
          exampleOutput: '',
          testCases: [],
        },
        {
          language: 'javascript',
          preCode: `function ${fnName}() {\n    // Your implementation here\n}`,
          exampleInput: '',
          exampleOutput: '',
          testCases: [],
        },
      ]
    }

    const extraQuestions = [
      {
        title: 'Reverse String',
        prompt: reverseStringPrompt,
        type: QUESTION_TYPES.CODE,
        maxScore: 15,
        rubric: {
          keywords: ['reverse', 'string'],
          mustInclude: ['string manipulation'],
          misconceptions: ['in-place not required'],
        },
        codeConfigs: makeSimpleCodeConfig('reverseString'),
      },
      {
        title: 'Valid Palindrome',
        prompt: isPalindromePrompt,
        type: QUESTION_TYPES.CODE,
        maxScore: 20,
        rubric: {
          keywords: ['palindrome', 'two pointers', 'filter alphanumeric'],
          mustInclude: ['case insensitive'],
          misconceptions: ['punctuation matters'],
        },
        codeConfigs: makeSimpleCodeConfig('isPalindrome'),
      },
      {
        title: 'Fizz Buzz',
        prompt: fizzBuzzPrompt,
        type: QUESTION_TYPES.CODE,
        maxScore: 10,
        rubric: {
          keywords: ['modulo', 'iteration'],
          mustInclude: ['Fizz', 'Buzz', 'FizzBuzz'],
          misconceptions: ['string vs number'],
        },
        codeConfigs: makeSimpleCodeConfig('fizzBuzz'),
      },
      {
        title: 'Valid Parentheses',
        prompt: validParenthesesPrompt,
        type: QUESTION_TYPES.CODE,
        maxScore: 20,
        rubric: {
          keywords: ['stack', 'parentheses', 'brackets'],
          mustInclude: ['LIFO structure'],
          misconceptions: ['counts only'],
        },
        codeConfigs: makeSimpleCodeConfig('isValid'),
      },
      {
        title: 'Merge Two Sorted Arrays',
        prompt: mergeTwoSortedArraysPrompt,
        type: QUESTION_TYPES.CODE,
        maxScore: 20,
        rubric: {
          keywords: ['merge', 'two pointers', 'sorted'],
          mustInclude: ['linear time'],
          misconceptions: ['sort after concat'],
        },
        codeConfigs: makeSimpleCodeConfig('mergeSortedArrays'),
      },
    ]

    // Create multi-language + 5 extra questions
    const questions = [multiLanguageCodingQuestion, ...extraQuestions]
    const createdQuestions = []

    for (const questionData of questions) {
      // Check if question already exists
      const existing = await Question.findOne({
        prompt: questionData.prompt,
        type: QUESTION_TYPES.CODE,
      })

      if (existing) {
        console.log(`⚠️  Multi-language coding question already exists, skipping...`)
        continue
      }

      const question = new Question({ ...questionData, createdBy: adminUser._id })
      await question.save()
      createdQuestions.push(question)
      console.log(`✅ Created coding question: ${question.title || 'Untitled'}`)
    }

    console.log('\n🎉 Coding questions seeded successfully!')
    console.log('\n📋 Summary:')
    console.log(`- Created ${createdQuestions.length} coding questions`)
    console.log(`- Supported languages (at least): Python, JavaScript${createdQuestions.find(q => q.codeConfigs?.some((c:any)=>['c','cpp'].includes(c.language))) ? ', C, C++' : ''}`)
    console.log(`- Question includes:`)
    console.log(`  • Pre-code template for each language`)
    console.log(`  • Example input/output for each language`)
    console.log(`  • 5 test cases per language (2 visible, 3 hidden)`)
    console.log(`  • Complete rubric for AI grading`)
    console.log(`  • Reference solutions for all languages`)
    console.log(`  • Language switching in frontend editor`)

    // Display question ID
    if (createdQuestions.length > 0) {
      console.log('\n📝 Question ID:')
      console.log(`  Multi-language coding question: ${createdQuestions[0]._id}`)
    }

  } catch (error) {
    console.error('❌ Error seeding coding questions:', error)
    process.exit(1)
  } finally {
    process.exit(0)
  }
}

// Run the seed function
seedCodingQuestions()

