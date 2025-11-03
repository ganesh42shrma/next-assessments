'use client'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import MCQQuestion from '@/components/questions/MCQQuestion'
import ShortAnswerQuestion from '@/components/questions/ShortAnswerQuestion'
import ScenarioQuestion from '@/components/questions/ScenarioQuestion'
import CodeQuestion from '@/components/questions/CodeQuestion'
import AudioQuestion from '@/components/questions/AudioQuestion'

interface Props {
  question: any
  index: number
  value: string
  onChange: (answer: string) => void
}

export default function QuestionCard({ question, index, value, onChange }: Props) {
  const props = { question, value, onChange }
  const content = (() => {
    switch (question.type) {
      case 'mcq':
        return <MCQQuestion {...props} />
      case 'short':
        return <ShortAnswerQuestion {...props} />
      case 'scenario':
        return <ScenarioQuestion {...props} />
      case 'code':
        return <CodeQuestion {...props} />
      case 'audio':
        return <AudioQuestion {...props} />
      default:
        return <div>Unsupported question type</div>
    }
  })()

  return (
    <Card className="mb-6">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Badge variant="outline">{question.type.toUpperCase()}</Badge>
          <span>Question {index + 1}</span>
        </CardTitle>
      </CardHeader>
      <CardContent>
        {content}
      </CardContent>
    </Card>
  )
}


