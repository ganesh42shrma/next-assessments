'use client'

import { useState } from 'react'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Card, CardContent } from '@/components/ui/card'
import { AlertCircle } from 'lucide-react'
import { HTMLContent } from '@/components/ui/html-content'

interface ScenarioQuestionProps {
  question: {
    _id: string
    prompt: string
    maxScore: number
  }
  value: string
  onChange: (answer: string) => void
}

export default function ScenarioQuestion({ question, value, onChange }: ScenarioQuestionProps) {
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
      
      <Card className="bg-blue-50 border-blue-200">
        <CardContent className="pt-4">
          <div className="flex items-start gap-2">
            <AlertCircle className="w-5 h-5 text-blue-600 mt-0.5" />
            <div className="text-sm text-blue-800">
              <p className="font-medium mb-1">Scenario-based Question</p>
              <p>Please provide a detailed response considering all aspects of the scenario. Think about different perspectives and provide a comprehensive answer.</p>
            </div>
          </div>
        </CardContent>
      </Card>
      
      <div className="space-y-2">
        <Label htmlFor={`answer-${question._id}`}>Your Response</Label>
        <Textarea
          id={`answer-${question._id}`}
          value={answer}
          onChange={handleChange}
          placeholder="Provide your detailed response to the scenario..."
          rows={8}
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
