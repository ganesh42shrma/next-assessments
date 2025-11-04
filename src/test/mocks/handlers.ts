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

  // Judge0 Cloud API mock
  // Supports all languages with unified endpoint
  http.post('https://api.judge0.com/submissions', () => {
    return HttpResponse.json({
      stdout: 'Hello, World!\n',
      time: '0.001',
      memory: 1234,
      stderr: null,
      compile_output: null,
      status: {
        id: 3,
        description: 'Accepted',
      },
    })
  }),
  // RapidAPI-hosted Judge0 Cloud API mock (alternative)
  http.post('https://judge0-ce.p.rapidapi.com/submissions', () => {
    return HttpResponse.json({
      stdout: 'Hello, World!\n',
      time: '0.001',
      memory: 1234,
      stderr: null,
      compile_output: null,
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
