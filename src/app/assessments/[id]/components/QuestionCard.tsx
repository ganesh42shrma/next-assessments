'use client'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import MCQQuestion from '@/components/questions/MCQQuestion'
import ShortAnswerQuestion from '@/components/questions/ShortAnswerQuestion'
import ScenarioQuestion from '@/components/questions/ScenarioQuestion'
import CodeQuestion from '@/components/questions/CodeQuestion'
import AudioQuestion from '@/components/questions/AudioQuestion'
import AIInterviewQuestion from '@/components/questions/AIInterviewQuestion'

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
        return <MCQQuestion key={question._id} {...props} />
      case 'short':
        return <ShortAnswerQuestion key={question._id} {...props} />
      case 'scenario':
        return <ScenarioQuestion key={question._id} {...props} />
      case 'code':
        return <CodeQuestion key={question._id} {...props} />
      case 'audio':
        return <AudioQuestion key={question._id} {...props} />
      case 'ai-interview':
        return <AIInterviewQuestion key={question._id} {...props} />
      default:
        return <div>Unsupported question type</div>
    }
  })()

  // For code questions, the CodeQuestion component handles its own layout
  // For other questions, we need to make them scrollable
  const isCodeQuestion = question.type === 'code'
  
  return (
    <Card className={isCodeQuestion ? "h-full flex flex-col" : "h-full flex flex-col overflow-auto"}>
      <CardHeader className="flex-shrink-0">
        <CardTitle className="flex items-center gap-2">
          <Badge variant="outline">{question.type.toUpperCase()}</Badge>
          <span>Question {index + 1}</span>
        </CardTitle>
      </CardHeader>
      <CardContent className={isCodeQuestion ? "flex-1 overflow-hidden" : "flex-1 overflow-auto"}>
        {content}
      </CardContent>
    </Card>
  )
}


