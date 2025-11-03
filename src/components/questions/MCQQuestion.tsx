'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { Label } from '@/components/ui/label'
import { X } from 'lucide-react'
import { formatPrompt } from '@/utils/promptFormatter'

interface MCQQuestionProps {
  question: {
    _id: string
    prompt: string
    options: string[]
    maxScore: number
  }
  value: string
  onChange: (answer: string) => void
}

export default function MCQQuestion({ question, value, onChange }: MCQQuestionProps) {
  const [selectedOption, setSelectedOption] = useState(value)

  const handleOptionChange = (option: string) => {
    setSelectedOption(option)
    onChange(option)
  }

  const clearSelection = () => {
    setSelectedOption('')
    onChange('')
  }

  return (
    <div className="space-y-4">
      <div className="text-lg font-medium whitespace-pre-wrap">{formatPrompt(question.prompt)}</div>
      
      <RadioGroup value={selectedOption} onValueChange={handleOptionChange}>
        {question.options.map((option, index) => (
          <div key={index} className="flex items-center space-x-2">
            <RadioGroupItem value={option} id={`option-${index}`} />
            <Label htmlFor={`option-${index}`} className="flex-1 cursor-pointer">
              {option}
            </Label>
          </div>
        ))}
      </RadioGroup>

      {selectedOption && (
        <div className="flex justify-end">
          <Button variant="outline" size="sm" onClick={clearSelection}>
            <X className="w-4 h-4 mr-2" />
            Clear Selection
          </Button>
        </div>
      )}

      <div className="text-sm text-gray-500">
        Max Score: {question.maxScore} points
      </div>
    </div>
  )
}
