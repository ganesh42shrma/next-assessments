import { describe, it, expect, beforeEach, vi } from 'vitest'

// Set environment variables for Judge0
process.env.JUDGE0_API_KEY = 'test-api-key'
process.env.JUDGE0_API_BASE_URL = 'https://api.judge0.com'

// Mock axios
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

describe('Coding Question Basic Tests via Judge0 (harness disabled)', () => {
	beforeEach(() => {
		vi.clearAllMocks()
	})

	it('grades passing solution using stdin/expectedOutput', async () => {
		const { gradeCodeQuestion } = await import('@/lib/grading/code')

		// Two simple test cases: echo input and expect same output
		const question = {
			_id: 'q1',
			type: 'code',
			maxScore: 10,
			codeConfigs: [
				{
					language: 'javascript',
					preCode: 'function solve(){ const fs=require("fs"); const d=fs.readFileSync(0,"utf8").trim(); console.log(d); }',
					testCases: [
						{ input: 'hello', expectedOutput: 'hello', isHidden: false },
						{ input: 'world', expectedOutput: 'world', isHidden: false },
					],
				},
			],
		} as any

		// Mock Judge0 to return matching stdout for each call
		mockPostFn
			.mockResolvedValueOnce({
				data: { stdout: 'hello', stderr: null, compile_output: null, time: '0.01', status: { id: 3, description: 'Accepted' } },
			})
			.mockResolvedValueOnce({
				data: { stdout: 'world', stderr: null, compile_output: null, time: '0.01', status: { id: 3, description: 'Accepted' } },
			})

		const answer = JSON.stringify({ language: 'javascript', code: 'solve()' })
		const result = await gradeCodeQuestion(question, answer)

		expect(result.score).toBe(10)
		expect(result.judge0Result.status.description).toContain('Accepted')
	})

	it('awards partial score when one test fails', async () => {
		const { gradeCodeQuestion } = await import('@/lib/grading/code')

		const question = {
			_id: 'q2',
			type: 'code',
			maxScore: 10,
			codeConfigs: [
				{
					language: 'javascript',
					preCode: '',
					testCases: [
						{ input: 'a', expectedOutput: 'a', isHidden: false },
						{ input: 'b', expectedOutput: 'b', isHidden: false },
					],
				},
			],
		} as any

		// First passes, second fails
		mockPostFn
			.mockResolvedValueOnce({
				data: { stdout: 'a', stderr: null, compile_output: null, time: '0.01', status: { id: 3, description: 'Accepted' } },
			})
			.mockResolvedValueOnce({
				data: { stdout: 'x', stderr: null, compile_output: null, time: '0.01', status: { id: 3, description: 'Accepted' } },
			})

		// Code: print stdin as-is
		const answer = JSON.stringify({
			language: 'javascript',
			code: 'require("fs").readFileSync(0,"utf8").trim().split("\\n").forEach(l=>console.log(l))',
		})
		const result = await gradeCodeQuestion(question, answer)

		expect(result.score).toBeCloseTo(5, 5)
		expect(result.judge0Result.status.description).toContain('Partial')
	})
}


