import { describe, it, expect, beforeEach, vi } from 'vitest'
import { wrapCodeForExecution } from '@/lib/judge0Client'

describe.skip('Harness System Tests - All Patterns and Languages', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('Input Pattern Detection', () => {
    describe('nums_target pattern', () => {
      it('should detect nums_target from "nums = [...], target = X" format', () => {
        const code = 'class Solution { twoSum(nums, target) { return [0,1]; } }'
        const stdin = 'nums = [2,7,11,15], target = 9'
        const result = wrapCodeForExecution(code, 'javascript', stdin)
        
        expect(result.wrappedCode).toContain('nums')
        expect(result.wrappedCode).toContain('target')
        expect(result.processedStdin).toBe('')
      })

      it('should detect nums_target from "[...], X" format', () => {
        const code = 'class Solution { twoSum(nums, target) { return [0,1]; } }'
        const stdin = '[2,7,11,15], 9'
        const result = wrapCodeForExecution(code, 'javascript', stdin)
        
        expect(result.wrappedCode).toContain('nums')
        expect(result.wrappedCode).toContain('target')
      })
    })

    describe('array_only pattern', () => {
      it('should detect string array', () => {
        const code = 'class Solution { longestCommonPrefix(strs) { return ""; } }'
        const stdin = '["flower","flow","flight"]'
        const result = wrapCodeForExecution(code, 'javascript', stdin)
        
        expect(result.wrappedCode).toContain('arr')
      })

      it('should detect number array', () => {
        const code = 'class Solution { maxProfit(prices) { return 0; } }'
        const stdin = '[7,1,5,3,6,4]'
        const result = wrapCodeForExecution(code, 'javascript', stdin)
        
        expect(result.wrappedCode).toContain('arr')
      })
    })

    describe('two_params pattern', () => {
      it('should detect two parameter arrays', () => {
        const code = 'class Solution { addTwoNumbers(l1, l2) { return null; } }'
        const stdin = '[[2,4,3],[5,6,4]]'
        const result = wrapCodeForExecution(code, 'javascript', stdin)
        
        expect(result.wrappedCode).toContain('a')
        expect(result.wrappedCode).toContain('b')
      })
    })

    describe('string_param pattern', () => {
      it('should detect single string parameter', () => {
        const code = 'class Solution { longestPalindrome(s) { return ""; } }'
        const stdin = '"babad"'
        const result = wrapCodeForExecution(code, 'javascript', stdin)
        
        expect(result.wrappedCode).toContain('param')
      })
    })

    describe('raw pattern', () => {
      it('should use raw pattern when no input detected', () => {
        const code = 'console.log("Hello")'
        const stdin = ''
        const result = wrapCodeForExecution(code, 'javascript', stdin)
        
        expect(result.wrappedCode).toBe(code)
        expect(result.processedStdin).toBe('')
      })
    })
  })

  describe('Function Detection', () => {
    describe('JavaScript', () => {
      it('should detect class method', () => {
        const code = `
          class Solution {
            twoSum(nums, target) {
              return [0, 1];
            }
          }
        `
        const stdin = '[2,7,11,15], 9'
        const result = wrapCodeForExecution(code, 'javascript', stdin)
        
        expect(result.wrappedCode).toContain('twoSum')
      })

      it('should detect standalone function', () => {
        const code = 'function twoSum(nums, target) { return [0, 1]; }'
        const stdin = '[2,7,11,15], 9'
        const result = wrapCodeForExecution(code, 'javascript', stdin)
        
        expect(result.wrappedCode).toContain('twoSum')
      })

      it('BUG B2: should NOT detect arrow function (known bug)', () => {
        const code = 'const twoSum = (nums, target) => { return [0, 1]; }'
        const stdin = '[2,7,11,15], 9'
        const result = wrapCodeForExecution(code, 'javascript', stdin)
        
        // This is a known bug - arrow functions are not detected
        // The harness will likely use a fallback function name
        expect(result.wrappedCode).toContain('solve') // Fallback
      })
    })

    describe('Python', () => {
      it('should detect class method', () => {
        const code = `
          class Solution:
              def twoSum(self, nums, target):
                  return [0, 1]
        `
        const stdin = '[2,7,11,15], 9'
        const result = wrapCodeForExecution(code, 'python', stdin)
        
        expect(result.wrappedCode).toContain('twoSum')
      })

      it('should detect standalone function', () => {
        const code = 'def twoSum(nums, target):\n    return [0, 1]'
        const stdin = '[2,7,11,15], 9'
        const result = wrapCodeForExecution(code, 'python', stdin)
        
        expect(result.wrappedCode).toContain('twoSum')
      })
    })

    describe('Java', () => {
      it('should detect class method', () => {
        const code = `
          class Solution {
              public int[] twoSum(int[] nums, int target) {
                  return new int[]{0, 1};
              }
          }
        `
        const stdin = '[2,7,11,15], 9'
        const result = wrapCodeForExecution(code, 'java', stdin)
        
        expect(result.wrappedCode).toContain('twoSum')
      })

      it('BUG B4: should fail if class is not named Solution', () => {
        const code = `
          class MySolution {
              public int[] twoSum(int[] nums, int target) {
                  return new int[]{0, 1};
              }
          }
        `
        const stdin = '[2,7,11,15], 9'
        const result = wrapCodeForExecution(code, 'java', stdin)
        
        // This is a known bug - harness assumes "Solution" class
        // The harness will try to instantiate Solution, which doesn't exist
        expect(result.wrappedCode).toContain('Solution') // Hardcoded
      })
    })

    describe('C++', () => {
      it('should detect class method', () => {
        const code = `
          class Solution {
          public:
              vector<int> twoSum(vector<int>& nums, int target) {
                  return {0, 1};
              }
          };
        `
        const stdin = '[2,7,11,15], 9'
        const result = wrapCodeForExecution(code, 'cpp', stdin)
        
        expect(result.wrappedCode).toContain('twoSum')
      })
    })

    describe('Go', () => {
      it('should detect method on receiver', () => {
        const code = `
          type Solution struct {}
          func (s *Solution) twoSum(nums []int, target int) []int {
              return []int{0, 1}
          }
        `
        const stdin = '[2,7,11,15], 9'
        const result = wrapCodeForExecution(code, 'go', stdin)
        
        expect(result.wrappedCode).toContain('twoSum')
      })
    })
  })

  describe('Language-Specific Harness Generation', () => {
    describe('JavaScript', () => {
      it('should generate nums_target harness', () => {
        const code = 'class Solution { twoSum(nums, target) { return [0,1]; } }'
        const stdin = '[2,7,11,15], 9'
        const result = wrapCodeForExecution(code, 'javascript', stdin)
        
        expect(result.wrappedCode).toContain('new Solution()')
        expect(result.wrappedCode).toContain('JSON.stringify')
      })

      it('should generate two_params harness with ListNode helpers', () => {
        const code = 'class Solution { addTwoNumbers(l1, l2) { return null; } }'
        const stdin = '[[2,4,3],[5,6,4]]'
        const result = wrapCodeForExecution(code, 'javascript', stdin)
        
        expect(result.wrappedCode).toContain('ListNode')
        expect(result.wrappedCode).toContain('arrToList')
        expect(result.wrappedCode).toContain('listToArray')
      })
    })

    describe('Python', () => {
      it('should generate nums_target harness', () => {
        const code = 'class Solution:\n    def twoSum(self, nums, target):\n        return [0,1]'
        const stdin = '[2,7,11,15], 9'
        const result = wrapCodeForExecution(code, 'python', stdin)
        
        expect(result.wrappedCode).toContain('if __name__ == "__main__"')
        expect(result.wrappedCode).toContain('Solution()')
        expect(result.wrappedCode).toContain('json.dumps')
      })

      it('should add typing imports when needed', () => {
        const code = 'from typing import List\ndef twoSum(nums: List[int], target: int):\n    return [0,1]'
        const stdin = '[2,7,11,15], 9'
        const result = wrapCodeForExecution(code, 'python', stdin)
        
        // Should not duplicate typing import
        const importCount = (result.wrappedCode.match(/from typing import/g) || []).length
        expect(importCount).toBeLessThanOrEqual(1)
      })
    })

    describe('Java', () => {
      it('should generate nums_target harness', () => {
        const code = 'class Solution { public int[] twoSum(int[] nums, int target) { return new int[]{0,1}; } }'
        const stdin = '[2,7,11,15], 9'
        const result = wrapCodeForExecution(code, 'java', stdin)
        
        expect(result.wrappedCode).toContain('public class Main')
        expect(result.wrappedCode).toContain('Solution')
      })
    })

    describe('C++', () => {
      it('should generate nums_target harness', () => {
        const code = 'class Solution { public: vector<int> twoSum(vector<int>& nums, int target) { return {0,1}; } };'
        const stdin = '[2,7,11,15], 9'
        const result = wrapCodeForExecution(code, 'cpp', stdin)
        
        expect(result.wrappedCode).toContain('int main()')
        expect(result.wrappedCode).toContain('Solution')
      })
    })

    describe('C', () => {
      it('should generate nums_target harness', () => {
        const code = 'int* twoSum(int* nums, int numsSize, int target, int* returnSize) { return NULL; }'
        const stdin = '[2,7,11,15], 9'
        const result = wrapCodeForExecution(code, 'c', stdin)
        
        expect(result.wrappedCode).toContain('int main()')
        expect(result.wrappedCode).toContain('twoSum')
      })
    })

    describe('Go', () => {
      it('should generate nums_target harness', () => {
        const code = 'func twoSum(nums []int, target int) []int { return []int{0,1} }'
        const stdin = '[2,7,11,15], 9'
        const result = wrapCodeForExecution(code, 'go', stdin)
        
        expect(result.wrappedCode).toContain('func main()')
        expect(result.wrappedCode).toContain('twoSum')
      })
    })
  })

  describe('Edge Cases', () => {
    it('should handle empty stdin', () => {
      const code = 'console.log("Hello")'
      const stdin = ''
      const result = wrapCodeForExecution(code, 'javascript', stdin)
      
      expect(result.wrappedCode).toBe(code)
      expect(result.processedStdin).toBe('')
    })

    it('should handle provided function name', () => {
      const code = 'class Solution { myFunction(nums, target) { return [0,1]; } }'
      const stdin = '[2,7,11,15], 9'
      const result = wrapCodeForExecution(code, 'javascript', stdin, 'myFunction')
      
      expect(result.wrappedCode).toContain('myFunction')
    })

    it('should handle code without class or function', () => {
      const code = 'const x = 5;\nconsole.log(x);'
      const stdin = ''
      const result = wrapCodeForExecution(code, 'javascript', stdin)
      
      // Should not crash, return code as-is or with minimal wrapping
      expect(result.wrappedCode).toBeDefined()
    })

    it('should handle malformed JSON in stdin', () => {
      const code = 'class Solution { twoSum(nums, target) { return [0,1]; } }'
      const stdin = '[invalid json'
      const result = wrapCodeForExecution(code, 'javascript', stdin)
      
      // Should fallback to raw pattern
      expect(result.wrappedCode).toBeDefined()
    })
  })

  describe('Complex Patterns', () => {
    it('should handle tree pattern', () => {
      const code = 'class Solution { maxDepth(root) { return 0; } }'
      const stdin = '{"tree": [3,9,20,null,null,15,7]}'
      const result = wrapCodeForExecution(code, 'javascript', stdin)
      
      expect(result.wrappedCode).toContain('TreeNode')
      expect(result.wrappedCode).toContain('arrayToTree')
    })

    it('should handle graph pattern', () => {
      const code = 'class Solution { canFinish(n, edges) { return true; } }'
      const stdin = '{"n": 2, "edges": [[1,0]]}'
      const result = wrapCodeForExecution(code, 'javascript', stdin)
      
      expect(result.wrappedCode).toContain('graph')
    })

    it('should handle OOP pattern', () => {
      const code = 'class MyClass { constructor(val) { this.val = val; } }'
      const stdin = '{"oop": {"className": "MyClass", "ctorArgs": [5], "method": "getVal", "args": []}}'
      const result = wrapCodeForExecution(code, 'javascript', stdin)
      
      expect(result.wrappedCode).toContain('MyClass')
    })
  })
})

