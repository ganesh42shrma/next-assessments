'use client'

import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import CodeQuestionViewDialog from './CodeQuestionViewDialog'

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
      const answerKey = question?.answerKey
      const correctIndices = new Set<number>()
      const pushByLabel = (label: string) => {
        const l = (label || '').trim().toLowerCase()
        const map: Record<string, number> = { a: 0, b: 1, c: 2, d: 3, e: 4, f: 5 }
        const letter = l.replace(/^option\s+/g, '')
        if (map[letter] !== undefined) correctIndices.add(map[letter])
      }
      const pushByNumber = (n: number) => {
        if (Number.isFinite(n)) {
          if (n >= 0 && n < options.length) correctIndices.add(n)
          else if (n >= 1 && n <= options.length) correctIndices.add(n - 1)
        }
      }
      const handleString = (s: string) => {
        if (!s) return
        const parts = s.split(/\|\||,|;|\n/)
        if (parts.length > 1) {
          parts.forEach((p) => pushByLabel(p))
        } else {
          pushByLabel(s)
        }
      }
      if (Array.isArray(answerKey)) {
        answerKey.forEach((v: any) => {
          if (typeof v === 'number') pushByNumber(v)
          else if (typeof v === 'string') handleString(v)
        })
      } else if (typeof answerKey === 'number') {
        pushByNumber(answerKey)
      } else if (typeof answerKey === 'string') {
        handleString(answerKey)
      }

      return (
        <div className="space-y-4">
          <div>
            <h3 className="font-medium mb-2">Prompt</h3>
            <p className="text-sm text-muted-foreground whitespace-pre-wrap">{question.prompt}</p>
          </div>
          <div>
            <h3 className="font-medium mb-2">Options</h3>
            <ul className="space-y-2">
              {options.map((opt, idx) => (
                <li
                  key={idx}
                  className={`text-sm rounded-md px-2 py-1 border ${correctIndices.has(idx) ? 'bg-[var(--primary)] text-[var(--primary-foreground)] border-[var(--primary)]' : 'border-border'}`}
                >
                  {opt}
                </li>
              ))}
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
          <p className="text-sm text-muted-foreground whitespace-pre-wrap">{question.prompt}</p>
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


