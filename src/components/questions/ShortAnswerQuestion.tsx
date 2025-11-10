'use client'

import { useState } from 'react'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { HTMLContent } from '@/components/ui/html-content'

interface ShortAnswerQuestionProps {
  question: {
    _id: string
    prompt: string
    maxScore: number
  }
  value: string
  onChange: (answer: string) => void
}

export default function ShortAnswerQuestion({ question, value, onChange }: ShortAnswerQuestionProps) {
  const [answer, setAnswer] = useState(value)

  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const newAnswer = e.target.value
    setAnswer(newAnswer)
    onChange(newAnswer)
  }

  return (
    <div className="space-y-4">
      <div className="text-lg font-medium">
        <HTMLContent content={question.prompt || ''} />
      </div>
      
      <div className="space-y-2">
        <Label htmlFor={`answer-${question._id}`}>Your Answer</Label>
        <Textarea
          id={`answer-${question._id}`}
          value={answer}
          onChange={handleChange}
          placeholder="Enter your answer here..."
          rows={4}
          className="resize-none"
        />
        <div className="flex justify-between text-sm text-gray-500">
          <span>{answer.length} characters</span>
          <span>Max Score: {question.maxScore} points</span>
        </div>
      </div>
    </div>
  )
}
