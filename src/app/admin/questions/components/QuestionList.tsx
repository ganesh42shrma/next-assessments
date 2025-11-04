'use client'

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Edit, Trash2, Sparkles, Eye, Play } from 'lucide-react'
import Link from 'next/link'
import { useState } from 'react'
import { ConfirmDialog } from '@/components/ui/confirm-dialog'
import { formatPromptPreview } from '@/utils/promptFormatter'
import QuestionViewDialog from './QuestionViewDialog'

function getTypeBadgeStyle(type?: string): React.CSSProperties {
  const t = (type || '').toLowerCase()
  // Subtle badges: muted background with colored text+border (no yellow, no white bg)
  if (t === 'code') return { background: 'var(--muted)', color: 'var(--black)', border: '1px solid var(--black)' }
  if (t === 'mcq') return { background: 'var(--muted)', color: 'var(--ring)', border: '1px solid var(--ring)' }
  if (t === 'short') return { background: 'var(--muted)', color: 'var(--success)', border: '1px solid var(--success)' }
  if (t === 'scenario') return { background: 'var(--muted)', color: 'var(--warning)', border: '1px solid var(--warning)' }
  if (t === 'audio') return { background: 'var(--muted)', color: 'var(--destructive)', border: '1px solid var(--destructive)' }
  return { background: 'var(--muted)', color: 'var(--foreground)', border: '1px solid var(--border)' }
}

function getLanguageBadgeClass(lang?: string): string {
  const language = (lang || '').toLowerCase()
  const map: Record<string, string> = {
    javascript: 'bg-yellow-100 text-yellow-800 border-yellow-300',
    typescript: 'bg-indigo-100 text-indigo-800 border-indigo-300',
    python: 'bg-blue-100 text-blue-800 border-blue-300',
    java: 'bg-orange-100 text-orange-800 border-orange-300',
    cpp: 'bg-purple-100 text-purple-800 border-purple-300',
    c: 'bg-gray-100 text-gray-800 border-gray-300',
    csharp: 'bg-green-100 text-green-800 border-green-300',
    php: 'bg-indigo-100 text-indigo-800 border-indigo-300',
    ruby: 'bg-red-100 text-red-800 border-red-300',
    go: 'bg-cyan-100 text-cyan-800 border-cyan-300',
    rust: 'bg-orange-100 text-orange-800 border-orange-300',
    swift: 'bg-pink-100 text-pink-800 border-pink-300',
    kotlin: 'bg-violet-100 text-violet-800 border-violet-300',
  }
  return map[language] || 'bg-gray-100 text-gray-800 border-gray-300'
}

interface Props {
  questions: any[]
  onEdit: (q: any) => void
  onDuplicate: (q: any) => void
  onDelete?: (q: any) => void
  fetching?: boolean
  emptyMessage?: string
}

export default function QuestionList({ questions, onEdit, onDuplicate: _onDuplicate, onDelete, fetching, emptyMessage }: Props) {
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [toDelete, setToDelete] = useState<any>(null)
  const [viewDialogOpen, setViewDialogOpen] = useState(false)
  const [questionToView, setQuestionToView] = useState<any>(null)
  function getCorrectOptionIndices(question: any): Set<number> {
    const options: string[] = Array.isArray(question.options) ? question.options : []
    const indices = new Set<number>()
    const raw = question?.answerKey

    const pushByLabel = (label: string) => {
      const l = label.trim().toLowerCase()
      const map: Record<string, number> = { a: 0, b: 1, c: 2, d: 3 }
      // "Option B" or "B"
      const letter = l.replace(/^option\s+/g, '')
      if (map[letter] !== undefined) {
        indices.add(map[letter])
      }
    }

    const pushByText = (text: string) => {
      const t = text.trim().toLowerCase()
      const idx = options.findIndex((o) => o.trim().toLowerCase() === t)
      if (idx >= 0) indices.add(idx)
    }

    const pushByNumber = (n: number) => {
      if (Number.isFinite(n)) {
        // support 0-based or 1-based
        if (n >= 0 && n < options.length) indices.add(n)
        else if (n >= 1 && n <= options.length) indices.add(n - 1)
      }
    }

    const handleString = (s: string) => {
      if (!s) return
      // split common delimiters: 'A||C', 'A,C', 'Option A || Option C'
      const parts = s.split(/\|\||,|;|\n/)
      if (parts.length > 1) {
        parts.forEach((p) => {
          pushByLabel(p)
          pushByText(p)
        })
        return
      }
      pushByLabel(s)
      pushByText(s)
    }

    if (Array.isArray(raw)) {
      raw.forEach((v) => {
        if (typeof v === 'number') pushByNumber(v)
        else if (typeof v === 'string') handleString(v)
      })
    } else if (typeof raw === 'string') {
      handleString(raw)
    } else if (typeof raw === 'number') {
      pushByNumber(raw)
    }

    return indices
  }

  if (!fetching && questions.length === 0) {
    return (
      <div className="rounded-md border hr-border bg-muted/40 p-6 text-center">
        <p className="hr-text-secondary">{emptyMessage || 'No questions found.'}</p>
      </div>
    )
  }

  return (
    <div className="grid gap-4">
      {questions.map((question) => (
        <Card key={question._id} className="hr-card">
          <CardHeader className="hr-card-header">
            <div className="flex justify-between items-start">
              <div className="flex-1">
                <CardTitle className="text-lg hr-text-primary line-clamp-2">
                  {question.type === 'code' && question.title ? question.title : formatPromptPreview(question.prompt, 150)}
                </CardTitle>
                <CardDescription className="mt-2 hr-text-secondary">
                  <div className="flex items-center gap-2">
                    <Badge style={getTypeBadgeStyle(question.type)}>
                      {question.type.toUpperCase()}
                    </Badge>
                    {question.isAIGenerated && (
                      <Badge
                        style={{
                          background: 'rgba(37,99,235,0.12)',
                          color: 'rgb(37,99,235)',
                          border: '1px solid rgba(37,99,235,0.35)'
                        }}
                      >
                        <span className="inline-flex items-center">
                          <Sparkles className="w-3 h-3 mr-1" /> AI
                        </span>
                      </Badge>
                    )}
                    <span>Max Score: {question.maxScore}</span>
                    <span>Version: {question.rubricVersion}</span>
                  </div>
                </CardDescription>
              </div>
              <div className="flex gap-2">
                <Button
                  size="sm"
                  style={{ background: 'var(--black)', color: 'var(--black-foreground)' }}
                  onClick={() => { setQuestionToView(question); setViewDialogOpen(true) }}
                  title="View Question Details"
                >
                  <Eye className="w-4 h-4 text-white" />
                </Button>
                {question.type === 'code' && (
                  <Link href={`/admin/questions/${question._id}/test`}>
                    <Button
                      size="sm"
                      style={{ background: 'var(--black)' }}
                      className="text-white"
                      title="Open Admin Code Tester"
                    >
                      <Play className="w-4 h-4 text-white mr-2" />
                      Test Code
                    </Button>
                  </Link>
                )}
                <Button
                  size="sm"
                  style={{ background: 'var(--black)', color: 'var(--black-foreground)' }}
                  onClick={() => onEdit(question)}
                  title="Edit Question"
                >
                  <Edit className="w-4 h-4 text-white" />
                </Button>
                {/* Copy/Duplicate button removed per requirements */}
                <Button
                  size="sm"
                  style={{ background: 'var(--black)', color: 'var(--black-foreground)' }}
                  onClick={() => { setToDelete(question); setConfirmOpen(true) }}
                  title="Delete Question"
                >
                  <Trash2 className="w-4 h-4 text-white" />
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent className="hr-text-secondary">
            {question.type === 'mcq' ? (
              (() => {
                const correct = getCorrectOptionIndices(question)
                const labels = ['A', 'B', 'C', 'D', 'E', 'F']
                const correctLabels = Array.from(correct)
                  .sort((a, b) => a - b)
                  .map((i) => labels[i] || String(i + 1))
                const correctTexts = Array.isArray(question.options)
                  ? Array.from(correct)
                      .sort((a, b) => a - b)
                      .map((i) => question.options[i])
                      .filter(Boolean)
                  : []
                return (
                  <div className="mt-2">
                    <p className="text-sm font-medium hr-text-primary">
                      Correct answer{correct.size > 1 ? 's' : ''}: {correctLabels.join(', ')}{correctTexts.length ? ' — ' : ''}
                      {correctTexts.length ? correctTexts.join(', ') : ''}
                    </p>
                  </div>
                )
              })()
            ) : (
              question.options && question.options.length > 0 && (
                <div className="mt-2">
                  <p className="text-sm font-medium hr-text-primary">Options:</p>
                  <ul className="list-disc list-inside text-sm hr-text-secondary">
                    {(() => {
                      const correct = getCorrectOptionIndices(question)
                      return question.options.map((option: string, index: number) => (
                        <li key={index} className={correct.has(index) ? 'text-green-600 font-medium' : ''}>{option}</li>
                      ))
                    })()}
                  </ul>
                </div>
              )
            )}
            {(question.codeConfigs && question.codeConfigs.length > 0) ? (
              <div className="mt-2 flex flex-wrap gap-2">
                {question.codeConfigs.map((c: any, i: number) => (
                  <Badge key={i} className={getLanguageBadgeClass(c.language)}>{c.language}</Badge>
                ))}
              </div>
            ) : (
              question.language && (
                <div className="mt-2">
                  <Badge className={getLanguageBadgeClass(question.language)}>{question.language}</Badge>
                </div>
              )
            )}
          </CardContent>
        </Card>
      ))}
      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="Delete question?"
        description="This action cannot be undone. The question will be permanently removed."
        confirmText="Delete"
        confirmVariant="destructive"
        onConfirm={async () => {
          if (!toDelete?._id) return
          try {
            await fetch(`/api/questions/${toDelete._id}`, { method: 'DELETE' })
            if (onDelete) onDelete(toDelete)
            else if (typeof window !== 'undefined') window.location.reload()
          } finally {
            setToDelete(null)
          }
        }}
      />
      {questionToView && (
        <QuestionViewDialog
          open={viewDialogOpen}
          onOpenChange={setViewDialogOpen}
          question={questionToView}
        />
      )}
    </div>
  )
}


