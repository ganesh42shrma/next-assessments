'use client'

import { Button } from '@/components/ui/button'

interface Props {
  questions: Array<{ _id: string }>
  currentIndex: number
  onSelect: (index: number) => void
}

export default function QuestionNav({ questions, currentIndex, onSelect }: Props) {
  return (
    <div className="mb-6">
      <div className="flex flex-wrap gap-2">
        {questions.map((q, index) => (
          <Button
            key={q._id}
            variant={index === currentIndex ? 'default' : 'outline'}
            size="sm"
            onClick={() => onSelect(index)}
            className="w-10 h-10 p-0"
          >
            {index + 1}
          </Button>
        ))}
      </div>
    </div>
  )
}


