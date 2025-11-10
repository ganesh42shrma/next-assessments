'use client'

import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { CheckCircle2, XCircle } from 'lucide-react'
import CodeQuestionViewDialog from './CodeQuestionViewDialog'
import { HTMLContent } from '@/components/ui/html-content'

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  question: any
}

export default function QuestionViewDialog({ open, onOpenChange, question }: Props) {
  if (!question) return null
  if (question.type === 'code') {
    return (
      <CodeQuestionViewDialog open={open} onOpenChange={onOpenChange} question={question} />
    )
  }

  const renderContent = () => {
    if (question.type === 'mcq') {
      const options: string[] = Array.isArray(question.options) ? question.options : []
      const normalizedOptions = options.map((opt) => (opt || '').trim().toLowerCase())
      const answerKey = question?.answerKey
      const correctIndices = new Set<number>()

      const pushByIndex = (index: number) => {
        if (Number.isInteger(index) && index >= 0 && index < options.length) {
          correctIndices.add(index)
        }
      }

      const pushByValue = (value: string) => {
        const trimmed = (value || '').trim()
        if (!trimmed) return

        const lower = trimmed.toLowerCase()
        const labelMatch = lower.match(/^(option\s*)?([a-f])$/)
        if (labelMatch) {
        const map: Record<string, number> = { a: 0, b: 1, c: 2, d: 3, e: 4, f: 5 }
          const idx = map[labelMatch[2]]
          if (idx !== undefined) {
            pushByIndex(idx)
            return
          }
        }

        const found = normalizedOptions.findIndex((opt) => opt === lower)
        if (found !== -1) {
          pushByIndex(found)
        }
      }

      const parseAnswer = (val: any) => {
        if (typeof val === 'number') {
          pushByIndex(val >= 1 && val <= options.length ? val - 1 : val)
        } else if (typeof val === 'string') {
          val
            .split(/\|\||,|;|\n/)
            .map((part) => part.trim())
            .filter(Boolean)
            .forEach((part) => pushByValue(part))
        } else if (Array.isArray(val)) {
          val.forEach(parseAnswer)
        }
      }

      parseAnswer(answerKey)

      return (
        <div className="space-y-4">
          <div>
            <h3 className="font-medium mb-2">Prompt</h3>
            <div className="text-sm text-muted-foreground">
              <HTMLContent content={question.prompt || ''} />
            </div>
          </div>
          <div>
            <h3 className="font-medium mb-2">Options</h3>
            <ul className="space-y-2">
              {options.map((opt, idx) => {
                const isCorrect = correctIndices.has(idx)
                return (
                <li
                  key={idx}
                    className={`flex items-center gap-2 text-sm rounded-md px-3 py-2 border transition-colors ${
                      isCorrect
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                        : 'border-border bg-background text-muted-foreground'
                    }`}
                  >
                    {isCorrect ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                    ) : (
                      <XCircle className="h-4 w-4 text-destructive" />
                    )}
                    <span className="text-sm font-medium text-foreground">{opt}</span>
                </li>
                )
              })}
            </ul>
          </div>
        </div>
      )
    }

    // Default view for short/scenario/audio
    return (
      <div className="space-y-4">
        <div>
          <h3 className="font-medium mb-2">Prompt</h3>
          <div className="text-sm text-muted-foreground">
            <HTMLContent content={question.prompt || ''} />
          </div>
        </div>
        {question.answerKey && (
          <div>
            <h3 className="font-medium mb-2">Answer Key</h3>
            <p className="text-sm text-muted-foreground whitespace-pre-wrap">{String(question.answerKey)}</p>
          </div>
        )}
      </div>
    )
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl w-[95vw] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Question Details</DialogTitle>
        </DialogHeader>
        {renderContent()}
      </DialogContent>
    </Dialog>
  )
}


