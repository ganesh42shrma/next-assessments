import { http, HttpResponse } from 'msw'

export const handlers = [
  // Auth handlers
  http.post('/api/auth/signin', () => {
    return HttpResponse.json({ success: true })
  }),

  // Questions handlers
  http.get('/api/questions', () => {
    return HttpResponse.json([])
  }),

  // Assignments handlers
  http.get('/api/assignments', () => {
    return HttpResponse.json([])
  }),

  // Compiler service mocks
  // Pyodide endpoint (Python)
  http.post('https://compiler.machinehack.com/', () => {
    return HttpResponse.json({
      stdout: 'Hello, World!',
      time: 0.123,
      memory: 45.67,
      stderr: null,
      status: {
        id: 1,
        description: 'Accepted',
      },
    })
  }),
  // Judge0-CE endpoint (other languages)
  http.post('https://compiler.machinehack.com/judge0-ce', () => {
    return HttpResponse.json({
      stdout: 'Hello, World!\n',
      time: '0.001',
      memory: 1234,
      stderr: null,
      status: {
        id: 3,
        description: 'Accepted',
      },
    })
  }),

  // Hugging Face text generation mock (for grading)
  http.post('https://api-inference.huggingface.co/models/codellama/*', () => {
    return HttpResponse.json({
      generated_text: JSON.stringify({
        correctness: 'Correct',
        score: 5,
        rationale: 'Good answer',
        suggestions: ['Keep up the good work']
      })
    })
  }),

  // Hugging Face text classification mock (for toxicity)
  http.post('https://api-inference.huggingface.co/models/unitary/toxic-bert', () => {
    return HttpResponse.json([
      { label: 'toxic', score: 0.1 },
      { label: 'severe_toxic', score: 0.05 },
      { label: 'obscene', score: 0.03 },
    ])
  }),
]
