import '@testing-library/jest-dom/vitest'
import { beforeAll, afterEach, afterAll } from 'vitest'
import { server } from './mocks/server'

// Set up test environment variables
process.env.JUDGE0_API_KEY = process.env.JUDGE0_API_KEY || 'test-api-key'
process.env.JUDGE0_API_BASE_URL = process.env.JUDGE0_API_BASE_URL || 'https://api.judge0.com'
process.env.NEXTAUTH_SECRET = process.env.NEXTAUTH_SECRET || 'test-secret'

// Establish API mocking before all tests
beforeAll(() => server.listen())

// Reset any request handlers that we may add during the tests,
// so they don't affect other tests
afterEach(() => server.resetHandlers())

// Clean up after the tests are finished
afterAll(() => server.close())
