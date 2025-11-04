import { describe, it, expect, beforeEach, vi } from 'vitest'

// Set environment variables
process.env.JUDGE0_API_KEY = 'test-api-key'
process.env.JUDGE0_API_BASE_URL = 'https://api.judge0.com'

// Mock axios before importing judge0Client
// Use vi.hoisted to create mock function that can be accessed
const mockPostFn = vi.hoisted(() => vi.fn())
vi.mock('axios', () => {
  return {
    default: {
      create: vi.fn(() => ({
        post: mockPostFn,
      })),
    },
  }
})

// Import after mocks
import { wrapCodeForExecution, submitCodeAndWait, getLanguageId } from '@/lib/judge0Client'

describe('Harness + Compiler Integration E2E Tests', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    // Mock successful Judge0 API response
    mockPostFn.mockResolvedValue({
      data: {
        stdout: '[0,1]\n',
        stderr: null,
        compile_output: null,
        time: '0.001',
        memory: '1234',
        status: {
          id: 3,
          description: 'Accepted',
        },
      },
    })
  })

  describe('JavaScript Harness Integration', () => {
    it('should wrap JavaScript code with nums_target pattern correctly', () => {
      const sourceCode = `
        class Solution {
          twoSum(nums, target) {
            const map = new Map();
            for (let i = 0; i < nums.length; i++) {
              const complement = target - nums[i];
              if (map.has(complement)) {
                return [map.get(complement), i];
              }
              map.set(nums[i], i);
            }
            return [];
          }
        }
      `
      const stdin = '[2,7,11,15], 9'
      const result = wrapCodeForExecution(sourceCode, 'javascript', stdin)
      
      expect(result.wrappedCode).toContain('twoSum')
      expect(result.wrappedCode).toContain('nums')
      expect(result.wrappedCode).toContain('target')
      expect(result.processedStdin).toBe('')
    })

    it('should wrap JavaScript code with array_only pattern correctly', () => {
      const sourceCode = `
        class Solution {
          longestCommonPrefix(strs) {
            if (strs.length === 0) return "";
            let prefix = strs[0];
            for (let i = 1; i < strs.length; i++) {
              while (!strs[i].startsWith(prefix)) {
                prefix = prefix.slice(0, -1);
                if (prefix === "") return "";
              }
            }
            return prefix;
          }
        }
      `
      const stdin = '["flower","flow","flight"]'
      const result = wrapCodeForExecution(sourceCode, 'javascript', stdin)
      
      expect(result.wrappedCode).toContain('longestCommonPrefix')
      expect(result.wrappedCode).toContain('arr')
      expect(result.processedStdin).toBe('')
    })

    it('should wrap JavaScript code with two_params pattern correctly', () => {
      const sourceCode = `
        class Solution {
          addTwoNumbers(l1, l2) {
            let dummy = new ListNode(0);
            let cur = dummy;
            let carry = 0;
            while (l1 || l2 || carry) {
              let sum = (l1?.val || 0) + (l2?.val || 0) + carry;
              carry = Math.floor(sum / 10);
              cur.next = new ListNode(sum % 10);
              cur = cur.next;
              l1 = l1?.next;
              l2 = l2?.next;
            }
            return dummy.next;
          }
        }
      `
      const stdin = '[[2,4,3], [5,6,4]]'
      const result = wrapCodeForExecution(sourceCode, 'javascript', stdin)
      
      expect(result.wrappedCode).toContain('addTwoNumbers')
      expect(result.wrappedCode).toContain('arrToList')
      expect(result.processedStdin).toBe('')
    })

    it('should execute wrapped JavaScript code through Judge0 API', async () => {
      const sourceCode = `
        class Solution {
          twoSum(nums, target) {
            return [0, 1];
          }
        }
      `
      const stdin = '[2,7,11,15], 9'
      const { wrappedCode, processedStdin } = wrapCodeForExecution(sourceCode, 'javascript', stdin)
      const languageId = getLanguageId('javascript')
      
      const result = await submitCodeAndWait(wrappedCode, languageId, processedStdin, '[0,1]')
      
      expect(result.status.id).toBe(3)
      expect(result.stdout).toBeTruthy()
      expect(mockPostFn).toHaveBeenCalled()
    })
  })

  describe('Python Harness Integration', () => {
    it('should wrap Python code with nums_target pattern correctly', () => {
      const sourceCode = `
        class Solution:
            def twoSum(self, nums, target):
                map = {}
                for i, num in enumerate(nums):
                    complement = target - num
                    if complement in map:
                        return [map[complement], i]
                    map[num] = i
                return []
      `
      const stdin = '[2,7,11,15], 9'
      const result = wrapCodeForExecution(sourceCode, 'python', stdin)
      
      expect(result.wrappedCode).toContain('twoSum')
      expect(result.wrappedCode).toContain('if __name__ == "__main__"')
      expect(result.wrappedCode).toContain('json.dumps')
      expect(result.processedStdin).toBe('')
    })

    it('should wrap Python code with array_only pattern correctly', () => {
      const sourceCode = `
        class Solution:
            def longestCommonPrefix(self, strs):
                if not strs:
                    return ""
                prefix = strs[0]
                for s in strs[1:]:
                    while not s.startswith(prefix):
                        prefix = prefix[:-1]
                        if not prefix:
                            return ""
                return prefix
      `
      const stdin = '["flower","flow","flight"]'
      const result = wrapCodeForExecution(sourceCode, 'python', stdin)
      
      expect(result.wrappedCode).toContain('longestCommonPrefix')
      expect(result.wrappedCode).toContain('arr')
      expect(result.processedStdin).toBe('')
    })

    it('should execute wrapped Python code through Judge0 API', async () => {
      const sourceCode = `
        class Solution:
            def twoSum(self, nums, target):
                return [0, 1]
      `
      const stdin = '[2,7,11,15], 9'
      const { wrappedCode, processedStdin } = wrapCodeForExecution(sourceCode, 'python', stdin)
      const languageId = getLanguageId('python')
      
      const result = await submitCodeAndWait(wrappedCode, languageId, processedStdin, '[0,1]')
      
      expect(result.status.id).toBe(3)
      expect(result.stdout).toBeTruthy()
      expect(mockPostFn).toHaveBeenCalled()
    })
  })

  describe('Java Harness Integration', () => {
    it('should wrap Java code with nums_target pattern correctly', () => {
      const sourceCode = `
        class Solution {
          public int[] twoSum(int[] nums, int target) {
            return new int[]{0, 1};
          }
        }
      `
      const stdin = '[2,7,11,15], 9'
      const result = wrapCodeForExecution(sourceCode, 'java', stdin)
      
      expect(result.wrappedCode).toContain('twoSum')
      expect(result.wrappedCode).toContain('public class Main')
      expect(result.wrappedCode).toContain('JsonHelper')
      expect(result.processedStdin).toBe('')
    })

    it('should execute wrapped Java code through Judge0 API', async () => {
      const sourceCode = `
        class Solution {
          public int[] twoSum(int[] nums, int target) {
            return new int[]{0, 1};
          }
        }
      `
      const stdin = '[2,7,11,15], 9'
      const { wrappedCode, processedStdin } = wrapCodeForExecution(sourceCode, 'java', stdin)
      const languageId = getLanguageId('java')
      
      const result = await submitCodeAndWait(wrappedCode, languageId, processedStdin, '[0,1]')
      
      expect(result.status.id).toBe(3)
      expect(result.stdout).toBeTruthy()
      expect(mockPostFn).toHaveBeenCalled()
    })
  })

  describe('C++ Harness Integration', () => {
    it('should wrap C++ code with nums_target pattern correctly', () => {
      const sourceCode = `
        class Solution {
        public:
          vector<int> twoSum(vector<int>& nums, int target) {
            return {0, 1};
          }
        };
      `
      const stdin = '[2,7,11,15], 9'
      const result = wrapCodeForExecution(sourceCode, 'cpp', stdin)
      
      expect(result.wrappedCode).toContain('twoSum')
      expect(result.wrappedCode).toContain('int main()')
      expect(result.processedStdin).toBe('')
    })

    it('should execute wrapped C++ code through Judge0 API', async () => {
      const sourceCode = `
        class Solution {
        public:
          vector<int> twoSum(vector<int>& nums, int target) {
            return {0, 1};
          }
        };
      `
      const stdin = '[2,7,11,15], 9'
      const { wrappedCode, processedStdin } = wrapCodeForExecution(sourceCode, 'cpp', stdin)
      const languageId = getLanguageId('cpp')
      
      const result = await submitCodeAndWait(wrappedCode, languageId, processedStdin, '[0,1]')
      
      expect(result.status.id).toBe(3)
      expect(result.stdout).toBeTruthy()
      expect(mockPostFn).toHaveBeenCalled()
    })
  })

  describe('C Harness Integration', () => {
    it('should wrap C code with nums_target pattern correctly', () => {
      const sourceCode = `
        int* twoSum(int* nums, int numsSize, int target, int* returnSize) {
          *returnSize = 2;
          int* result = (int*)malloc(2 * sizeof(int));
          result[0] = 0;
          result[1] = 1;
          return result;
        }
      `
      const stdin = '[2,7,11,15], 9'
      const result = wrapCodeForExecution(sourceCode, 'c', stdin)
      
      expect(result.wrappedCode).toContain('twoSum')
      expect(result.wrappedCode).toContain('int main()')
      expect(result.processedStdin).toBe('')
    })

    it('should execute wrapped C code through Judge0 API', async () => {
      const sourceCode = `
        int* twoSum(int* nums, int numsSize, int target, int* returnSize) {
          *returnSize = 2;
          int* result = (int*)malloc(2 * sizeof(int));
          result[0] = 0;
          result[1] = 1;
          return result;
        }
      `
      const stdin = '[2,7,11,15], 9'
      const { wrappedCode, processedStdin } = wrapCodeForExecution(sourceCode, 'c', stdin)
      const languageId = getLanguageId('c')
      
      const result = await submitCodeAndWait(wrappedCode, languageId, processedStdin, '[0,1]')
      
      expect(result.status.id).toBe(3)
      expect(result.stdout).toBeTruthy()
      expect(mockPostFn).toHaveBeenCalled()
    })
  })

  describe('Go Harness Integration', () => {
    it('should wrap Go code with nums_target pattern correctly', () => {
      const sourceCode = `
        type Solution struct {}
        
        func (s *Solution) twoSum(nums []int, target int) []int {
          return []int{0, 1}
        }
      `
      const stdin = '[2,7,11,15], 9'
      const result = wrapCodeForExecution(sourceCode, 'go', stdin)
      
      expect(result.wrappedCode).toContain('twoSum')
      expect(result.wrappedCode).toContain('package main')
      expect(result.wrappedCode).toContain('json.Marshal')
      expect(result.processedStdin).toBe('')
    })

    it('should execute wrapped Go code through Judge0 API', async () => {
      const sourceCode = `
        type Solution struct {}
        
        func (s *Solution) twoSum(nums []int, target int) []int {
          return []int{0, 1}
        }
      `
      const stdin = '[2,7,11,15], 9'
      const { wrappedCode, processedStdin } = wrapCodeForExecution(sourceCode, 'go', stdin)
      const languageId = getLanguageId('go')
      
      const result = await submitCodeAndWait(wrappedCode, languageId, processedStdin, '[0,1]')
      
      expect(result.status.id).toBe(3)
      expect(result.stdout).toBeTruthy()
      expect(mockPostFn).toHaveBeenCalled()
    })
  })

  describe('Input Pattern Detection', () => {
    it('should detect nums_target pattern correctly', () => {
      const sourceCode = 'class Solution { twoSum(nums, target) {} }'
      const stdin = '[2,7,11,15], 9'
      const result = wrapCodeForExecution(sourceCode, 'javascript', stdin)
      
      expect(result.wrappedCode).toContain('nums')
      expect(result.wrappedCode).toContain('target')
    })

    it('should detect array_only pattern correctly', () => {
      const sourceCode = 'class Solution { longestCommonPrefix(strs) {} }'
      const stdin = '["flower","flow","flight"]'
      const result = wrapCodeForExecution(sourceCode, 'javascript', stdin)
      
      expect(result.wrappedCode).toContain('arr')
    })

    it('should detect string_param pattern correctly', () => {
      const sourceCode = 'class Solution { longestPalindrome(s) {} }'
      const stdin = '"babad"'
      const result = wrapCodeForExecution(sourceCode, 'javascript', stdin)
      
      expect(result.wrappedCode).toContain('param')
    })

    it('should detect two_params pattern correctly', () => {
      const sourceCode = 'class Solution { addTwoNumbers(l1, l2) {} }'
      const stdin = '[[2,4,3], [5,6,4]]'
      const result = wrapCodeForExecution(sourceCode, 'javascript', stdin)
      
      expect(result.wrappedCode).toContain('arrToList')
    })

    it('should handle empty stdin without wrapping', () => {
      const sourceCode = 'class Solution { solve() {} }'
      const stdin = ''
      const result = wrapCodeForExecution(sourceCode, 'javascript', stdin)
      
      expect(result.wrappedCode).toBe(sourceCode)
      expect(result.processedStdin).toBe('')
    })
  })

  describe('Function Detection', () => {
    it('should detect function names in JavaScript class methods', () => {
      const sourceCode = `
        class Solution {
          twoSum(nums, target) {
            return [];
          }
        }
      `
      const stdin = '[2,7], 9'
      const result = wrapCodeForExecution(sourceCode, 'javascript', stdin)
      
      expect(result.wrappedCode).toContain('twoSum')
      expect(result.wrappedCode).not.toContain('solve')
    })

    it('should detect function names in Python class methods', () => {
      const sourceCode = `
        class Solution:
            def twoSum(self, nums, target):
                return []
      `
      const stdin = '[2,7], 9'
      const result = wrapCodeForExecution(sourceCode, 'python', stdin)
      
      expect(result.wrappedCode).toContain('twoSum')
    })

    it('should detect function names in Java class methods', () => {
      const sourceCode = `
        class Solution {
          public int[] twoSum(int[] nums, int target) {
            return new int[]{};
          }
        }
      `
      const stdin = '[2,7], 9'
      const result = wrapCodeForExecution(sourceCode, 'java', stdin)
      
      expect(result.wrappedCode).toContain('twoSum')
    })

    it('should detect function names in C++ class methods', () => {
      const sourceCode = `
        class Solution {
        public:
          vector<int> twoSum(vector<int>& nums, int target) {
            return {};
          }
        };
      `
      const stdin = '[2,7], 9'
      const result = wrapCodeForExecution(sourceCode, 'cpp', stdin)
      
      expect(result.wrappedCode).toContain('twoSum')
    })

    it('should detect function names in Go methods', () => {
      const sourceCode = `
        type Solution struct {}
        func (s *Solution) twoSum(nums []int, target int) []int {
          return []int{}
        }
      `
      const stdin = '[2,7], 9'
      const result = wrapCodeForExecution(sourceCode, 'go', stdin)
      
      expect(result.wrappedCode).toContain('twoSum')
    })

    it('should use provided function name when available', () => {
      const sourceCode = `
        class Solution {
          myFunction(nums, target) {
            return [];
          }
        }
      `
      const stdin = '[2,7], 9'
      const result = wrapCodeForExecution(sourceCode, 'javascript', stdin, 'myFunction')
      
      expect(result.wrappedCode).toContain('myFunction')
    })
  })

  describe('Error Handling', () => {
    it('should handle invalid language gracefully', () => {
      const sourceCode = 'class Solution { test() {} }'
      const stdin = '[1,2], 3'
      
      expect(() => {
        wrapCodeForExecution(sourceCode, 'invalid_lang', stdin)
      }).not.toThrow()
    })

    it('should handle missing function name gracefully', () => {
      const sourceCode = '// Just comments'
      const stdin = '[1,2], 3'
      
      const result = wrapCodeForExecution(sourceCode, 'javascript', stdin)
      
      expect(result.wrappedCode).toContain('solve')
    })

    it('should handle Judge0 API errors', async () => {
      mockPostFn.mockRejectedValueOnce(new Error('API Error'))

      const sourceCode = 'class Solution { test() {} }'
      const stdin = '[1,2], 3'
      const { wrappedCode, processedStdin } = wrapCodeForExecution(sourceCode, 'javascript', stdin)
      const languageId = getLanguageId('javascript')
      
      await expect(
        submitCodeAndWait(wrappedCode, languageId, processedStdin)
      ).rejects.toThrow()
    })
  })

  describe('Edge Cases', () => {
    it('should handle code with no input pattern (raw)', () => {
      const sourceCode = 'class Solution { solve() {} }'
      const stdin = '{"custom": "input"}'
      const result = wrapCodeForExecution(sourceCode, 'javascript', stdin)
      
      expect(result.wrappedCode).toContain('solve')
    })

    it('should handle very long code', () => {
      const longCode = 'class Solution { ' + 'test() {} '.repeat(1000) + ' }'
      const stdin = '[1,2], 3'
      
      const result = wrapCodeForExecution(longCode, 'javascript', stdin)
      
      expect(result.wrappedCode.length).toBeGreaterThan(longCode.length)
    })

    it('should handle special characters in stdin', () => {
      const sourceCode = 'class Solution { test(s) {} }'
      const stdin = '"test\\nstring\\twith\\rspecial"'
      
      const result = wrapCodeForExecution(sourceCode, 'javascript', stdin)
      
      expect(result.wrappedCode).toBeTruthy()
    })
  })
})
