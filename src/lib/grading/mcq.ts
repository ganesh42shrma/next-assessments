export function gradeMCQ(question: any, answer: string): number {
  if (!question.answerKey || !answer) {
    return 0
  }

  const normalizedAnswer = answer.trim().toLowerCase()
  const normalizedKey = question.answerKey.trim().toLowerCase()

  return normalizedAnswer === normalizedKey ? question.maxScore : 0
}


